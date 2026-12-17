# Gera as prévias da estalagem a partir do Hospedaria.blend (Blender 4.5, EEVEE).
# blender -b Hospedaria.blend --python previas_padaria.py -- <pasta de saída>
import bpy, math, sys, os
from mathutils import Vector

saida = sys.argv[sys.argv.index('--') + 1]
os.makedirs(saida, exist_ok=True)
cena = bpy.context.scene
try:
    cena.render.engine = 'BLENDER_EEVEE_NEXT'
except TypeError:
    cena.render.engine = 'BLENDER_EEVEE'
cena.render.resolution_x, cena.render.resolution_y = 1400, 900
cena.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
mundo = bpy.data.worlds.new('céu') if not cena.world else cena.world
cena.world = mundo; mundo.use_nodes = True
bg = next(n for n in mundo.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.62, 0.72, 0.85, 1); bg.inputs['Strength'].default_value = 0.9

# chão externo de terra batida para dar contexto
bpy.ops.mesh.primitive_plane_add(size=70, location=(0, 0, -0.002))
chao = bpy.context.active_object; chao.name = 'chão de contexto'
mc = bpy.data.materials.new('terra'); mc.use_nodes = True
next(n for n in mc.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.42, 0.33, 0.22, 1)
chao.data.materials.append(mc)

sol = bpy.data.lights.new('sol', 'SUN'); sol.energy = 3.2; sol.angle = math.radians(3)
so = bpy.data.objects.new('sol', sol); cena.collection.objects.link(so)
so.rotation_euler = (math.radians(50), math.radians(8), math.radians(-35))
luz = bpy.data.lights.new('brilho do forno', 'POINT'); luz.energy = 60; luz.color = (1, 0.55, 0.25)
lo = bpy.data.objects.new('brilho do forno', luz); cena.collection.objects.link(lo); lo.location = (-10.45, -5.2, 0.9)
luz2 = bpy.data.lights.new('luz interna', 'AREA'); luz2.energy = 900; luz2.size = 14
lo2 = bpy.data.objects.new('luz interna', luz2); cena.collection.objects.link(lo2); lo2.location = (-2, 2, 2.9)

cam_d = bpy.data.cameras.new('câmera'); cam = bpy.data.objects.new('câmera', cam_d); cena.collection.objects.link(cam)
cena.camera = cam

def mirar(pos, alvo, lente=32, orto=None):
    cam.location = pos
    d = Vector(alvo) - Vector(pos)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if orto:
        cam_d.type = 'ORTHO'; cam_d.ortho_scale = orto
    else:
        cam_d.type = 'PERSP'; cam_d.lens = lente

def grupos_visiveis(ocultos):
    for ob in bpy.data.objects:
        g = ob.get('grupo_validacao')
        if g in ('cobertura', 'pavimento_superior', 'vegetacao'):
            ob.hide_render = g in ocultos

def foto(nome):
    cena.render.filepath = os.path.join(saida, nome)
    bpy.ops.render.render(write_still=True)

grupos_visiveis([])
mirar((-16, -24, 12), (0, -1, 2.0), 30)
foto('hospedaria-fachada.png')
mirar((20, 17, 13), (0, 0, 2.0), 30)
foto('hospedaria-fundos.png')
mirar((-1.0, -6.6, 1.7), (-4, 3.5, 2.6), 20)
foto('hospedaria-patio.png')
grupos_visiveis(['cobertura'])
mirar((9, -21, 21), (-0.5, 0.5, 1.5), 30)
foto('hospedaria-sem-telhado.png')
grupos_visiveis(['cobertura', 'pavimento_superior', 'vegetacao'])
lo2.data.energy = 0
mirar((6, -19, 25), (-0.5, 0.5, 0.5), 30)
foto('hospedaria-terreo.png')
mirar((0, -0.01, 40), (0, 0, 0), orto=26)
foto('hospedaria-planta-terreo.png')
mirar((-8.45, 1.35, 1.75), (-11.2, 3.0, 0.5), 16)
lo2.data.energy = 900
foto('hospedaria-quarto.png')
mirar((6.25, -1.2, 2.2), (11.0, 1.2, 0.5), 17)
foto('hospedaria-estabulo.png')
mirar((-5.6, -3.0, 1.8), (-10.0, -6.5, 0.8), 18)
foto('hospedaria-refeitorio.png')
print('PREVIAS_OK')
