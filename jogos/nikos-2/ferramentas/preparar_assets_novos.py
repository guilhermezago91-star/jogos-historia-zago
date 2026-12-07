# Prepara os GLBs novos de modelos/{objetos,pessoas,animais} para o jogo (cópias em modelos/jogo/; os originais não são tocados).
# Uso: blender -b -P preparar_assets_novos.py -- <entrada.glb> <saida.glb>
# Passos: importa, reduz triângulos (Decimate), encolhe texturas, tira o verniz (clearcoat) dos animais e, nos objetos parados,
# centraliza (base em y=0, centro em x/z) e põe no tamanho real em metros. Pessoas e animais mantêm esqueleto e animações.
import bpy, sys, os, mathutils

ENTRADA, SAIDA = sys.argv[sys.argv.index('--') + 1:][:2]
NOME = os.path.splitext(os.path.basename(ENTRADA))[0]

# nome: (triângulos finais, textura máxima, tamanho real: ('h', metros de altura) | ('max', maior lado) | None = não mexe, rígido?)
CFG = {
    '1915_718_kylix': (5000, 1024, ('max', .36)),
    'amphorae-rack': (9000, 1024, None),
    'ancient_greek_aulos': (8000, 1024, ('max', .55)),
    'ancient_greek_jar': (5000, 1024, ('h', .70)),
    'ancient_greek_vase': (5000, 1024, ('h', .40)),
    'bell-krater': (5000, 1024, None),
    'black-figure-amphora': (5000, 1024, None),
    'bronze-brazier': (4400, 1024, ('h', 1.0)),
    'clay-oil-lamp': (2500, 1024, None),
    'doric-column': (3300, 1024, None),
    'grabstele__abschied_': (8000, 1024, ('h', 1.7)),
    'greek_jar': (4000, 1024, None),
    'greek_jar_2': (6000, 1024, ('h', .62)),
    'greek_lyre': (6000, 1024, None),
    'hoplite-shield': (3400, 1024, None),
    'kylix-cup': (3000, 1024, None),
    'lyre': (6600, 1024, None),
    'marble-altar': (5000, 1024, None),
    'greco-roman_loom': (3400, 1024, ('h', 1.8)),
    'greek-archer': (6500, 1024, 'rig'),
    'greek-general': (7000, 1024, 'rig'),
    'greek-hoplite': (7500, 1024, 'rig'),
    'bull': (6500, 1024, 'rig'),
    'dairy-cow': (6500, 1024, 'rig'),
    'sheep': (5500, 1024, 'rig'),
    'lamb': (4500, 1024, 'rig'),
}
ALVO, TEXMAX, TAM = CFG[NOME]
rig = TAM == 'rig'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRADA)
sc = bpy.context.scene
malhas = [o for o in sc.objects if o.type == 'MESH']

def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

total = sum(tris(o) for o in malhas)
print('TRIS_ANTES', NOME, total)
if total > ALVO:
    razao = ALVO / total
    for o in malhas:
        if o.data.users > 1: o.data = o.data.copy()
        if o.data.shape_keys: print('AVISO shape keys', o.name); continue
        m = o.modifiers.new('dec', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = razao
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        while o.modifiers[0] != m:
            bpy.ops.object.modifier_move_up(modifier=m.name)
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier=m.name)
print('TRIS_DEPOIS', NOME, sum(tris(o) for o in malhas))

for im in bpy.data.images:
    w, h = im.size
    if max(w, h) > TEXMAX and w and h:
        k = TEXMAX / max(w, h); im.scale(max(1, int(w * k)), max(1, int(h * k)))

for ma in bpy.data.materials:
    if not ma.node_tree: continue
    for n in ma.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            for nome in ('Coat Weight', 'Clearcoat'):
                if nome in n.inputs: n.inputs[nome].default_value = 0.0

if not rig:
    bpy.ops.object.select_all(action='DESELECT')
    for o in malhas:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in [o for o in sc.objects if o.type != 'MESH']:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in malhas: o.select_set(True)
    bpy.context.view_layer.objects.active = malhas[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    deps = bpy.context.evaluated_depsgraph_get()
    mn = mathutils.Vector((1e9,) * 3); mx = mathutils.Vector((-1e9,) * 3)
    for o in malhas:
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
    d = mx - mn; k = 1.0
    if TAM:
        k = (TAM[1] / d.z) if TAM[0] == 'h' else (TAM[1] / max(d))
    ctr = mathutils.Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    M = mathutils.Matrix.Scale(k, 4) @ mathutils.Matrix.Translation(-ctr)
    for o in malhas: o.matrix_world = M @ o.matrix_world
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    print('TAMANHO_FINAL', NOME, [round(x * k, 3) for x in d])
else:
    bpy.ops.object.select_all(action='SELECT')

bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', use_selection=False, export_image_format='JPEG', export_jpeg_quality=85,
    export_animations=rig, export_skins=rig, export_yup=True, export_apply=False)
print('OK', NOME, os.path.getsize(SAIDA))
