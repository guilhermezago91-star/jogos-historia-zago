"""Gera biblioteca, moradias, pilotos e imagens em arquivos independentes."""
import json
import math
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from arquitetura import (CORES, Pecas, bloco, casa, colecao, cobertura, degraus,
                          horta, instancia, material, mesa, parede, prisma)
from tipologias import TIPOS

ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=Path(ARGS[0]).resolve() if ARGS else HERE.parent
SOURCE=Path(ARGS[1]).resolve() if len(ARGS)>1 else HERE
FASE=ARGS[2] if len(ARGS)>2 else 'tudo'
RES=100 if 'prévia' not in ARGS else 60
REVIEW='revisao' in ARGS
bpy.context.preferences.filepaths.save_version=0
METRICAS=[]


def caminho(relative):
    p=OUT / relative
    p.parent.mkdir(parents=True,exist_ok=True)
    return p


def buscar_fonte(file):
    possibilities=(SOURCE/file,SOURCE/'0ad'/file,SOURCE/'lowpoly'/file)
    return next((p for p in possibilities if p.is_file()),possibilities[0])


def nova_base():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    from arquitetura import MATERIAIS
    MATERIAIS.clear()


def cena(nome):
    s=bpy.data.scenes.new(nome)
    bpy.context.window.scene=s
    s.unit_settings.system='NONE'
    s.world=bpy.data.worlds.new('Luz ambiente')
    s.world.use_nodes=True
    bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs[0].default_value=(.60,.70,.83,1)
    bg.inputs[1].default_value=.48
    s.render.engine='CYCLES'
    s.cycles.samples=7 if REVIEW else 10
    s.cycles.use_denoising=True
    s.cycles.max_bounces=3
    s.cycles.diffuse_bounces=2
    s.view_settings.view_transform='AgX'
    s.view_settings.exposure=.60
    sun=bpy.data.lights.new('Sol mediterrâneo','SUN')
    sun.energy=2.5
    sun.color=(1,.91,.77)
    sun.angle=.075
    lamp=bpy.data.objects.new('Sol mediterrâneo',sun)
    s.collection.objects.link(lamp)
    lamp.rotation_euler=Vector((.48,.39,-1)).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x=790
    s.render.resolution_y=592
    s.render.resolution_percentage=RES
    s.render.image_settings.file_format='PNG'
    shading=s.display.shading
    shading.light='STUDIO'
    shading.studiolight_rotate_z=.62
    shading.color_type='MATERIAL'
    shading.show_shadows=True
    shading.show_cavity=True
    shading.cavity_type='BOTH'
    shading.cavity_ridge_factor=1.03
    shading.cavity_valley_factor=1.13
    shading.curvature_ridge_factor=.80
    shading.curvature_valley_factor=.60
    shading.show_specular_highlight=False
    shading.background_type='WORLD'
    s.display.render_aa='16'
    s.display.shadow_shift=.15
    s.display.shadow_focus=.95
    s.display.light_direction=(.42,-.56,.71)
    c=bpy.data.cameras.new('Câmera de inspeção')
    cam=bpy.data.objects.new('Câmera de inspeção',c)
    s.collection.objects.link(cam)
    s.camera=cam
    c.clip_end=250
    return s


def enquadrar(s,where,target,scale=None,lens=44):
    cam=s.camera
    cam.location=where
    direction=Vector(target)-cam.location
    cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    if scale is None:
        cam.data.type='PERSP'
        cam.data.lens=lens
    else:
        cam.data.type='ORTHO'
        cam.data.ortho_scale=scale


def render(s,rel,where,target,scale=None,lens=44):
    bpy.context.window.scene=s
    enquadrar(s,where,target,scale,lens)
    s.render.filepath=str(caminho(rel))
    bpy.ops.render.render(write_still=True)
    print('RENDER',rel,flush=True)


def salvar(nome,s):
    bpy.context.window.scene=s
    for scr in bpy.data.screens:
        for area in scr.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.color_type='MATERIAL'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(caminho('blender/'+nome+'.blend')))


def importar(path):
    prior=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    bpy.context.view_layer.update()
    return list(set(bpy.data.objects)-prior)


def centralizar(objs, source, col, h=None, kit=False):
    import itertools
    from mathutils import Matrix
    source_inv=source.matrix_world.inverted() if source else Matrix.Identity(4)
    entries=[(o,source_inv @ o.matrix_world) for o in objs if o.type=='MESH']
    pts=[matrix@Vector(corner) for o,matrix in entries for corner in o.bound_box]
    low=[min(p[i] for p in pts) for i in range(3)]
    high=[max(p[i] for p in pts) for i in range(3)]
    shift=Vector(((low[0]+high[0])/2,(low[1]+high[1])/2,0 if kit else low[2]))
    scale=h/(high[2]-low[2]) if h else 1
    for i,(o,matrix) in enumerate(entries):
        mesh=o.data.copy()
        mesh.transform(Matrix.Scale(scale,4) @ Matrix.Translation(-shift) @ matrix)
        copy=bpy.data.objects.new(col.name+f' · malha {i+1}',mesh)
        col.objects.link(copy)
    return [b-a for a,b in zip(low,high)]


def props(s,mostrar=False):
    folder=bpy.data.collections.new('Objetos domésticos reaproveitados')
    folder.use_fake_user=True
    references={}
    sources=[('pithos','pithos_jar.glb',.69),('brazier','brazier.glb',.47),('kylix','kylix_cup.glb',.13)]
    for i,(key,file,height) in enumerate(sources):
        path=buscar_fonte(file)
        if not path.exists():
            continue
        made=importar(path)
        col=colecao(key,folder)
        col['origem']='jogos/nikos/modelos/lowpoly/'+file
        centralizar(made,None,col,height)
        for obj in made:
            bpy.data.objects.remove(obj,do_unlink=True)
        references[key]=col
        if mostrar:
            instancia(s.collection,col,'Referência · '+key,(i*2-2,5,0))
    return references


def metrica(col,kind):
    import bmesh
    bounds=[]
    triangles=invalid=loose=nonmanifold=0
    for ob in col.all_objects:
        if ob.type!='MESH':
            continue
        matrix=ob.matrix_world
        bounds.extend(tuple(matrix@Vector(v)) for v in ob.bound_box)
        me=ob.data
        me.calc_loop_triangles()
        triangles+=len(me.loop_triangles)
        invalid+=sum(f.area<1e-8 for f in me.polygons)
        bm=bmesh.new()
        bm.from_mesh(me)
        loose+=sum(not v.link_edges for v in bm.verts)
        nonmanifold+=sum(not e.is_manifold for e in bm.edges)
        bm.free()
    lo=[min(v[i] for v in bounds) for i in range(3)]
    hi=[max(v[i] for v in bounds) for i in range(3)]
    row={'id':col.name,'tipo':kind,'frente_u':round(hi[0]-lo[0],3),
        'fundo_u':round(hi[1]-lo[1],3),'altura_u':round(hi[2]-lo[2],3),
        'base_z':round(lo[2],4),'triangulos_arquitetura':triangles,
        'faces_degeneradas':invalid,'vertices_soltos':loose,'arestas_nao_manifold':nonmanifold,
        'acesso':col.get('acesso',''),'vão_entrada_u':col.get('vão_entrada_nominal_u',''),
        'descrição':col.get('descrição','')}
    METRICAS.append(row)
    return row


def exportar(s,col,rel):
    """Agrupa a geometria por setor e preserva o pivô do lote no GLB."""
    from mathutils import Matrix
    staging=colecao('Exportação temporária',s.collection)
    source_objects=set(col.all_objects)
    bucket_by_obj={ob:child.name.split('.')[0] for child in col.children for ob in child.all_objects}
    groups={}
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    for obj in dg.object_instances:
        if obj.object.type!='MESH':
            continue
        original=obj.object.original
        if not obj.is_instance and original in source_objects:
            key=bucket_by_obj.get(original,'Componentes')
        elif obj.is_instance and obj.parent and obj.parent.original in source_objects:
            key='Vida doméstica'
        else:
            continue
        data=obj.object.data
        matrix=obj.matrix_world.copy()
        bucket=groups.setdefault(key,{'v':[],'f':[],'m':[],'uv':[]})
        v,f,m,uv=(bucket[k] for k in ('v','f','m','uv'))
        offset=len(v)
        v.extend(tuple(matrix@a.co) for a in data.vertices)
        layer=data.uv_layers.active
        for poly in data.polygons:
            f.append(tuple(offset+i for i in poly.vertices))
            m.append(data.materials[poly.material_index] if len(data.materials) else material('Calcário claro'))
            coords=[tuple(layer.data[j].uv) for j in poly.loop_indices] if layer else [(0,0)]*len(poly.vertices)
            uv.extend(coords)
    bpy.ops.object.select_all(action='DESELECT')
    for group,data in groups.items():
        mesh=bpy.data.meshes.new(group)
        mesh.from_pydata(data['v'],[],data['f'])
        mesh.update()
        indices={}
        for poly,mat in zip(mesh.polygons,data['m']):
            if mat not in indices:
                indices[mat]=len(mesh.materials)
                mesh.materials.append(mat)
            poly.material_index=indices[mat]
        if any(u!=0 or v!=0 for u,v in data['uv']):
            layer=mesh.uv_layers.new()
            layer.data.foreach_set('uv',[x for a in data['uv'] for x in a])
        ob=bpy.data.objects.new(group,mesh)
        staging.objects.link(ob)
        ob.select_set(True)
    if not groups:
        raise RuntimeError(f'Exportação vazia: {rel}')
    bpy.ops.export_scene.gltf(filepath=str(caminho(rel)),export_format='GLB',
                              use_selection=True,export_yup=True,export_extras=False)
    for ob in list(staging.objects):
        mesh=ob.data
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.meshes.remove(mesh)
    bpy.data.collections.remove(staging)


def vista_casa(s,w,d,h):
    pad=math.hypot(w,d)*1.13
    enquadrar(s,(w*.78,-d*1.14,pad*.77),(0,0,max(.37,h*.29)),pad)


def render_casa(s,w,d,h,path,roof,base):
    pad=math.hypot(w,d)*1.13
    aim=(0,0,max(.38,h*.3))
    render(s,path+'/tres-quartos.png',(w*.8,-d*1.1,pad*.78),aim,pad)
    return


def construir_casas(base):
    nova_base()
    active=cena('Preparação')
    p=props(active)
    scenes=[]
    name='casas-base' if base else 'variantes-residenciais'
    for spec in TIPOS:
        is_base=spec[1]=='A'
        if is_base!=base:
            continue
        s=cena(f'H{spec[0]:02}_{spec[1]}')
        bank=colecao('Casas-base' if base else 'Variantes',s.collection)
        col,roof=casa(bank,spec,p)
        s.name=col.name
        w,d=spec[2:4]
        bpy.context.view_layer.update()
        record=metrica(col,'Casa-base' if base else 'Variante')
        vista_casa(s,w,d,record['altura_u'])
        bloco(s.collection,'Fundo de apresentação',-65,-65,-.16,65,65,-.015,'Fundo de estúdio')
        scenes.append((s,col,roof,w,d,record))
    bpy.data.scenes.remove(active)
    salvar(name,scenes[0][0])
    for s,col,roof,w,d,record in scenes:
        if REVIEW and not s.name.startswith(('H03','H06')):
            continue
        bpy.context.window.scene=s
        exportar(s,col,'glb/casas/'+s.name+'.glb')
        render_casa(s,w,d,record['altura_u'],'renders/'+('casas-base' if base else 'variantes')+'/'+s.name,roof,base)
    gravar_metricas(name)
    if base:
        sheet=cena('Prancha das sete tipologias')
        for idx,(_,col,_,w,d,_) in enumerate(scenes):
            x,y=[(-16,8),(-5,8),(6,8),(19,8),(-13,-6),(0,-6),(14,-6)][idx]
            instancia(sheet.collection,col,col.name,(x,y,0))
        bloco(sheet.collection,'Fundo de apresentação',-68,-68,-.25,68,68,-.015,'Fundo de estúdio')
        sheet.render.resolution_x=1450
        sheet.render.resolution_y=870
        render(sheet,'renders/casas-base/prancha-mesma-escala.png',(7,-38,40),(1,1,0),53)


def gravar_metricas(name):
    with caminho(f'catalogo/verificacao-{name}.json').open('w',encoding='utf-8') as f:
        json.dump(METRICAS,f,ensure_ascii=False,indent=2)
    METRICAS.clear()


def biblioteca():
    nova_base()
    s=cena('Biblioteca arquitetônica')
    bank=colecao('Componentes',s.collection)
    palette=colecao('Materiais',s.collection)
    for i,key in enumerate(CORES):
        x=-13.45+(i%13)*2.06
        y=7.9+(i//13)*1.05
        bloco(palette,key,x,y,0,x+1.58,y+.78,.23,key)
    props(s,True)
    rng=Random(509)
    group_specs=[
        ('parede_adobe','Adobe cru','wall',[]),('parede_rebocada','Reboco claro','wall',[]),
        ('embasamento_pedra','Pedra calcária','base',[]),('alvenaria_irregular','Adobe claro','stone',[]),
        ('muro','Reboco bege','muro',[]),('canto_reto','Reboco bege','angle',[]),
        ('canto_obliquo','Adobe claro','angle',[]),('empena','Reboco claro','roof',[]),
        ('viga','Madeira escurecida','block',[]),('pilar','Madeira natural','pillar',[]),
        ('coluna_domestica','Calcário claro','column',[]),
        ('batentes','Madeira natural','door',[(1.1,1.15,0,1.92,'aberto')]),
        ('porta_simples','Adobe claro','door',[(1.1,.96,0,1.92,'porta')]),
        ('porta_dupla','Reboco claro','door',[(1.1,1.28,0,1.92,'dupla')]),
        ('portao','Reboco bege','door',[(1.1,1.60,0,1.84,'portao')]),
        ('janela_alta','Reboco claro','wall',[(1.22,.42,1.31,1.78,'janela')]),
        ('cobertura_uma_agua','Adobe claro','roof',[]),('cobertura_duas_aguas','Reboco bege','roof',[]),
        ('cumeeira','Telha rubra','ridge',[]),('beiral','Madeira natural','eave',[]),
        ('telhas','Telha rubra','tiles',[]),('escada','Calcário claro','steps',[]),
        ('degrau','Pedra calcária','step',[]),('soco_escalonado','Pedra calcária','base_steps',[]),
        ('piso_domestico','Piso de terra','floor',[]),('piso_patio','Piso de pedra','floor',[]),
    ]
    groups=[]
    staging=colecao('Módulos na origem',s.collection)
    for i,(name,mat,kind,holes) in enumerate(group_specs):
        col=colecao(name,staging)
        if kind in ('wall','door','base','stone','muro','angle'):
            length=2.23
            height={'wall':2.21,'door':2.21,'base':.65,'stone':1.49,'muro':1.16,'angle':1.61}[kind]
            soco=height if kind in ('base','stone') else .33
            parede(col,name,(0,0),(length,0),0,height,mat,rng,holes,soco=soco)
            if kind=='angle':
                end=(2.23,1.35) if name.endswith('reto') else (1.72,1.20)
                parede(col,'Retorno da divisa',(length,0),end,0,height,mat,rng,soco=soco)
            if kind=='door' and name in ('batentes','porta_simples','porta_dupla','portao'):
                # Batente e folha são objetos reaproveitáveis sem a parede de demonstração.
                for ob in list(col.objects):
                    if '·' not in ob.name or 'embasamento' in ob.name:
                        bpy.data.objects.remove(ob,do_unlink=True)
        elif kind=='roof':
            coverage=colecao('Planos da cobertura',col)
            closure=colecao('Empenas',col)
            cobertura(coverage,closure,name,(.2,.2,2.4,1.6),.10,
                      's' if 'uma' in name else 'x',.52,mat,rng,.12)
            if name=='empena':
                for ob in list(coverage.objects):
                    bpy.data.objects.remove(ob,do_unlink=True)
        elif kind=='column':
            p=Pecas()
            points=[(.26+.16*math.cos(i*math.pi/4),.26+.16*math.sin(i*math.pi/4)) for i in range(8)]
            p.adicionar(prisma(points,.12,1.93),mat)
            p.caixa(0,0,0,.52,.52,.12,'Pedra calcária')
            p.caixa(.012,.012,1.93,.508,.508,2.03,mat)
            p.objeto(name,col)
        elif kind in ('steps','step'):
            degraus(col,name,0,0,0,1.28,.68 if kind=='steps' else .17,4 if kind=='steps' else 1)
        elif kind=='base_steps':
            for i in range(4):
                bloco(col,name,i*.49,0,0,i*.49+.48,.57,.21+i*.15,mat)
        else:
            dims={'block':(2.35,.21,.20),'pillar':(.24,.24,2.27),'floor':(2.28,1.48,.095),
                  'ridge':(.38,.21,.17),'eave':(2.25,.32,.14),'tiles':(.48,.30,.066)}[kind]
            if kind in ('tiles','ridge'):
                p=Pecas()
                length,depth,height=dims
                for k in range(4):
                    y=k*(depth+.023)
                    outline=[(0,y),(.46,y),(.48,y+depth*.64),(.42,y+depth),(.02,y+depth)]
                    p.adicionar(prisma(outline,0,[height*.55,height*.55,height,height,height]),'Telha ocre' if k%2 else mat)
                p.objeto(name,col)
            else:
                bloco(col,name,0,0,0,*dims,mat)
        bpy.context.view_layer.update()
        base=min((ob.matrix_world@Vector(v)).z for ob in col.all_objects
                 if ob.type=='MESH' for v in ob.bound_box)
        for ob in col.all_objects:
            ob.location.z-=base
        bpy.context.view_layer.update()
        metrica(col,'Componente')
        exportar(s,col,'glb/componentes/'+name+'.glb')
        tmp=bpy.data.collections.new(name+' · matriz')
        tmp.use_fake_user=True
        tmp.asset_mark()
        tmp.asset_data.description=f'{name.replace("_"," ").capitalize()} para arquitetura doméstica do Nikos 2.0'
        tmp.asset_data.tags.new('Nikos 2.0')
        tmp.asset_data.tags.new('Arquitetura residencial')
        for ob in list(col.objects):
            tmp.objects.link(ob)
        for child in list(col.children):
            tmp.children.link(child)
        bank.children.link(col)
        staging.children.unlink(col)
        for ob in list(col.objects):
            col.objects.unlink(ob)
        for child in list(col.children):
            col.children.unlink(child)
        # A matriz fica na origem e o exemplar de apresentação pode ser movido.
        x=-13.9+(i%7)*4.26
        y=-7.1+(i//7)*3.08
        instancia(col,tmp,name,(x,y,0))
        groups.append(tmp)
    s.render.resolution_x=1180
    s.render.resolution_y=820
    bloco(s.collection,'Fundo de apresentação',-45,-45,-.23,45,45,-.018,'Fundo de estúdio')
    view=((8,-34,38),(0,1,0),34)
    enquadrar(s,*view)
    salvar('biblioteca-arquitetonica',s)
    render(s,'renders/biblioteca.png',*view)
    gravar_metricas('biblioteca')


if __name__=='__main__':
    if FASE in ('kit','tudo'):
        biblioteca()
    if FASE in ('bases','tudo','residencias'):
        construir_casas(True)
    if FASE in ('variantes','tudo','residencias'):
        construir_casas(False)


