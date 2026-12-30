# TESTE: corpos do MakeHuman (complemento MPFB, só com o que vem instalado). Guarda pontos, faces, pesos e juntas de cada corpo.
# Rodar no Blender 5.3 (sem --factory-startup, para o complemento carregar): blender -b -P corpos.py -- <saída>
import bpy, sys, importlib, numpy as np
SAIDA = sys.argv[-1]
nome = next(m for m in list(sys.modules) if m.endswith('.mpfb')) if any(m.endswith('.mpfb') for m in sys.modules) else 'bl_ext.blender_org.mpfb'
if nome not in bpy.context.preferences.addons: bpy.ops.preferences.addon_enable(module=nome)
HS = importlib.import_module(nome + '.services.humanservice').HumanService; TS = importlib.import_module(nome + '.services.targetservice').TargetService
RACA = dict(asian=.0, caucasian=.85, african=.15)
GENTE = {   # idade no MakeHuman: 0 = bebê, 0.19 = criança, 0.5 = 25 anos, 1 = 90 anos
    'nikos': (dict(gender=1., age=.48, muscle=.55, weight=.45, proportions=.6, height=.5, cupsize=.5, firmness=.5, race=RACA), {}),
    'velho': (dict(gender=1., age=.93, muscle=.42, weight=.45, proportions=.4, height=.5, cupsize=.5, firmness=.5, race=RACA), {}),
    'mae': (dict(gender=0., age=.58, muscle=.45, weight=.52, proportions=.5, height=.5, cupsize=.45, firmness=.5, race=RACA), {}),
    'crianca': (dict(gender=.9, age=.24, muscle=.5, weight=.5, proportions=.5, height=.5, cupsize=.5, firmness=.5, race=RACA), {}),
    'menina': (dict(gender=.1, age=.29, muscle=.45, weight=.48, proportions=.55, height=.5, cupsize=.4, firmness=.5, race=RACA), {}),
    'avo': (dict(gender=0., age=.92, muscle=.42, weight=.52, proportions=.4, height=.5, cupsize=.45, firmness=.4, race=RACA), {}),
    'maduro': (dict(gender=1., age=.66, muscle=.55, weight=.54, proportions=.5, height=.5, cupsize=.5, firmness=.5, race=RACA), {}),
}
for quem, (macro, _) in GENTE.items():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    h = HS.create_human(mask_helpers=False, macro_detail_dict=macro)
    r = HS.add_builtin_rig(h, 'game_engine', import_weights=True)
    dg = bpy.context.evaluated_depsgraph_get(); e = h.evaluated_get(dg); me = e.to_mesh(); M = h.matrix_world
    V = np.array([(M @ v.co)[:] for v in me.vertices]); me.calc_loop_triangles(); T = np.array([t.vertices[:] for t in me.loop_triangles])
    gn = [g.name for g in h.vertex_groups]; G = np.zeros((len(V), len(gn)), 'f4')
    for i, v in enumerate(h.data.vertices):
        for g in v.groups: G[i, g.group] = g.weight
    ossos = [b.name for b in r.data.bones]; R = r.matrix_world
    ini = np.array([(R @ b.head_local)[:] for b in r.data.bones]); fim = np.array([(R @ b.tail_local)[:] for b in r.data.bones])
    P = lambda A: np.stack([A[:, 0], A[:, 2], -A[:, 1]], 1)   # y para cima, z para a frente, como no jogo
    np.savez_compressed(SAIDA + '/' + quem + '.npz', V=P(V), T=T, G=G, grupos=gn, ossos=ossos, ini=P(ini), fim=P(fim))
    print('CORPO', quem, len(V), len(T), 'altura', round(float(P(V)[G[:, gn.index('body')] > 0][:, 1].max()), 3), [g for g in gn if not g.startswith('joint') and g not in ossos][:30])
