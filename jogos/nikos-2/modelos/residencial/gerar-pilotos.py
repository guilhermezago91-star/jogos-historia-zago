"""Gera data/residencial/pilotos.json a partir dos catálogos de implantação da revisão do Opus (06/12/2026).

Uso: python gerar-pilotos.py <pasta Revisao-Opus-2026-12-06>
Guarda só o que o jogo precisa: quarteirão, casas (GLB, centro, giro, cota, lote) e se o interior é previsto como visitável
(tipologias H03, H04 e H06 = "Interior futuro" no catálogo; H02 e H05 = "Porta interativa futura"; H01 e H07 = cenográficas).
"""
import json, sys
from pathlib import Path

BAIRRO = {'019': 'block_019', '065': 'block_065', '067': 'block_067'}
INTERIOR = {'H03', 'H04', 'H06'}
NOMES = {'019': 'Cerâmico', '065': 'Melite', '067': 'Kydathenaion'}

pasta = Path(sys.argv[1]) / 'catalogo'
saida = {}
for pid, bloco in BAIRRO.items():
    d = json.loads((pasta / f'implantacao-{pid}.json').read_text(encoding='utf-8'))
    saida[pid] = {
        'nome': NOMES[pid], 'bloco': bloco,
        'casas': [{
            'glb': l['casa'], 'x': l['centro_xz'][0], 'z': l['centro_xz'][1], 'rot': l['rotação_rad'],
            'cota': l['cota_u'], 'w': l['lote_u'][0], 'd': l['lote_u'][1],
            'interior': l['casa'][:3] in INTERIOR
        } for l in d['lotes']],
        'espaco_aberto': d['espaço_aberto']
    }
# RES-03: a H03_A do 067 entrava até 0,19 u nas casas da fileira da frente. Fica 0,2 u mais curta, com a fachada sul no lugar.
for c in saida['067']['casas']:
    if c['glb'] == 'H03_A_Intermediaria':
        c.update(z=16.6, d=8.8, kz=0.9778)
destino = Path(__file__).resolve().parent.parent.parent / 'data' / 'residencial' / 'pilotos.json'
destino.parent.mkdir(parents=True, exist_ok=True)
destino.write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding='utf-8')
print('gravado', destino)
