"""Interiores 06/12/2026 (Claude): gera as casas revisadas dos três pilotos no Blender aberto (via Blender MCP).

Executar dentro do Blender (MCP execute_blender_code):
    exec(open(r'<repo>/jogos/nikos-2/modelos/residencial/fonte/revisar_interiores.py', encoding='utf-8').read())
    gerar(['H04_C_Abastada'])          # ou gerar() para as 13 casas dos pilotos

Base: arquitetura.py, tipologias.py e producao.py da revisão do Opus (06/12/2026), copiados para esta pasta.
As mudanças estão marcadas "Interiores 06/12" em arquitetura.py. Os GLBs do Opus (modelos/residencial/casas/)
não são tocados: as versões revisadas vão para modelos/residencial/casas-v2/, com niveis.json (chão próprio,
escadas, guardas e pavimento superior de cada casa, já no referencial glTF: x, z = -y do Blender, y para cima).
"""
import importlib
import json
import sys
from pathlib import Path

import bpy

FONTE = Path(r'C:/Users/guilh/Documents/GitHub/jogos-historia-zago/jogos/nikos-2/modelos/residencial/fonte')
RESID = FONTE.parent
MODELOS_10 = Path(r'C:/Users/guilh/Documents/GitHub/jogos-historia-zago/jogos/nikos/modelos')
BLEND = Path(r'C:/Users/guilh/Documents/Codex/2026-12-06/files-pasted-by-the-user-nikos-2/outputs/Revisao-Interiores-2026-12-06/blender/casas-interiores-v2.blend')

if str(FONTE) not in sys.path:
    sys.path.insert(0, str(FONTE))
for m in ('arquitetura', 'tipologias', 'producao'):
    if m in sys.modules:
        importlib.reload(sys.modules[m])
import arquitetura as A
import producao as PR
from tipologias import TIPOS

PR.OUT = RESID
PR.SOURCE = MODELOS_10

PILOTOS = ['H01_A_Popular', 'H01_B_Popular', 'H01_C_Popular', 'H02_A_PatioPopular', 'H02_B_PatioPopular',
           'H02_C_PatioPopular', 'H03_A_Intermediaria', 'H03_C_Intermediaria', 'H04_C_Abastada',
           'H05_A_Artesao', 'H05_B_Artesao', 'H06_A_Comerciante', 'H06_C_Comerciante']


def _gltf_r(r):
    x0, x1, y0, y1 = r[:4]
    return [round(x0, 3), round(x1, 3), round(-y1, 3), round(-y0, 3)]


def niveis_gltf():
    N = A.NIVEIS
    return {
        'pisos': [_gltf_r(p) + [round(p[4], 3), None if p[5] is None else round(p[5], 3)] for p in N['pisos']],
        'guardas': [_gltf_r(g) + [None if g[4] is None else round(g[4], 3), None if g[5] is None else round(g[5], 3)] for g in N['guardas']],
        'altos': [{'r': _gltf_r(a['r']), 'piso': round(a['piso'], 3), 'corte': round(a['corte'], 3)} for a in N['altos']],
    }


def gerar(nomes=None, salvar=True):
    nomes = nomes or PILOTOS
    A.MATERIAIS.clear()
    A.MATERIAIS.update({m.name: m for m in bpy.data.materials if m.name in A.CORES})   # sem cópias ".001"
    for o in bpy.data.objects:   # nada de fora (ex.: o cubo da cena inicial) entra na exportação
        try:
            o.select_set(False)
        except RuntimeError:
            pass
    prep = bpy.data.scenes.get('Preparação') or PR.cena('Preparação')
    props = {k: bpy.data.collections[k] for k in ('pithos', 'brazier', 'kylix') if k in bpy.data.collections}
    if len(props) < 3:
        props = PR.props(prep)
    destino = RESID / 'casas-v2' / 'niveis.json'
    niveis = json.loads(destino.read_text(encoding='utf-8')) if destino.exists() else {}
    feitas = []
    for spec in TIPOS:
        nome = f'H{spec[0]:02}_{spec[1]}_{A.NOMES[spec[0]-1]}'
        if nome not in nomes:
            continue
        velha = bpy.data.scenes.get(nome)
        if velha:
            for c in list(velha.collection.children_recursive):
                for o in list(c.objects):
                    bpy.data.objects.remove(o, do_unlink=True)
                bpy.data.collections.remove(c)
            bpy.data.scenes.remove(velha)
        s = PR.cena(nome)
        col, _ = A.casa(s.collection, spec, props)
        bpy.context.view_layer.update()
        PR.exportar(s, col, f'casas-v2/{nome}.glb')
        niveis[nome] = niveis_gltf()
        feitas.append(nome)
    destino.write_text(json.dumps(niveis, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    if salvar:
        BLEND.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True)
    return feitas
