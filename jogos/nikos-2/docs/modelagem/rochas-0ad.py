"""Rochas do Areópago (D-129): converte a FORMA de duas rochas do 0 A.D. para modelos/0ad/geology-rocks.glb.
Arte: Wildfire Games, 0 A.D., CC BY-SA 3.0; o GLB continua sob a mesma licença. A textura não vem: o jogo usa o desenho de calcário que já tem.
rocha-a = geology/gray_rock1 (gaia/wrld_rock_snow2.dae); rocha-c = geology/highland2 (gaia/wrld_rock_highland2.dae).
gray1 foi examinada e ficou de fora (18 triângulos, bloco simples demais).
Rodar:  blender -b --factory-startup -P rochas-0ad.py -- <INVENTARIO-ASSETS/teste-pecas-estaticas/converter.py> <saida.glb>
Reaproveita as funções de leitura do converter.py do inventário, sem alterá-lo, e grava apenas o GLB."""
import os, sys, tempfile
import bpy
from mathutils import Matrix

origem, saida = sys.argv[sys.argv.index("--") + 1:][:2]
# o converter cria pastas ao lado do próprio arquivo: aqui elas vão para a temporária do sistema
K = {"__name__": "converter", "__file__": os.path.join(tempfile.mkdtemp(), "converter.py")}
exec(compile(open(origem, encoding="utf8").read().split("relatorio = []")[0], origem, "exec"), K)

K["limpar"](); rochas = []
for nome, actor in (("rocha-a", "geology/gray_rock1"), ("rocha-c", "geology/highland2")):
    avisos = []; malhas = [o for o in K["montar"](actor + ".xml", avisos) if o.type == "MESH"]
    bpy.context.view_layer.update()
    for o in malhas:
        mundo = o.matrix_world.copy(); o.parent = None; o.data.transform(mundo); o.matrix_world = Matrix()
    bpy.ops.object.select_all(action="DESELECT")
    for o in malhas: o.select_set(True)
    bpy.context.view_layer.objects.active = malhas[0]
    if len(malhas) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = nome
    a, b = K["caixa"]([o]); o.data.transform(Matrix.Translation((-(a.x + b.x) / 2, -(a.y + b.y) / 2, -a.z)))   # pivô no chão, ao centro
    o.data.calc_loop_triangles(); print("ROCHA", nome, [round(v, 2) for v in b - a], len(o.data.loop_triangles), avisos); rochas.append(o)
for o in list(bpy.data.objects):
    if o not in rochas: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", export_materials="NONE")
