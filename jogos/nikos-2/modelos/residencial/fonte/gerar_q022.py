"""Quarteirão experimental block_022 (06/12/2026, Claude): as 6 casas da alternativa B na escala do Nikos.

Mesma planta e mesmos lotes das casas-v2; só mudam as alturas (paredes, portas, janelas, sobrado, muro da rua).
Não toca em casas/ nem em casas-v2/: grava em modelos/residencial/casas-q022/.

Rodar sem abrir o Blender (da pasta do repositório):
    "C:/Program Files/Blender Foundation/Blender 4.5/blender.exe" -b --factory-startup --python jogos/nikos-2/modelos/residencial/fonte/gerar_q022.py
"""
import sys
from pathlib import Path

import bpy

FONTE = Path(__file__).resolve().parent
RESID = FONTE.parent
MODELOS_10 = RESID.parents[2] / 'nikos' / 'modelos'
sys.path.insert(0, str(FONTE))
import tipologias as TP
import arquitetura as A
import producao as PR

CASAS = ['H01_A_Popular', 'H02_C_PatioPopular', 'H03_C_Intermediaria', 'H04_C_Abastada',
         'H05_B_Artesao', 'H06_A_Comerciante']

# Escala do Nikos (1,72 u; olhos a 1,62 u). Faixas do pedido: térreo 3,0–3,4; porta 2,1–2,4; peitoril 1,0–1,3;
# beiral do sobrado 5,8–6,5. A lista é alterada no lugar porque arquitetura.py guarda a mesma lista.
TP.ALTURAS[:] = [3.1, 3.2, 3.25, 3.4, 3.2, 3.25, 3.0]
A.SOBRADOS.update({(2, 'C', 0): 6.0, (4, 'C', 2): 6.3, (6, 'C', 0): 6.1})
A.ESCALA.update(porta=2.3, porta_estreita=2.2, peitoril=1.15, janela_topo=2.0, terreo=3.15,
                muro_extra=.5, peitoril_cima=1.1, janela_cima_topo=1.95,
                divisoria=2.7, vao_divisoria=2.3)

PR.OUT = RESID
PR.SOURCE = MODELOS_10


def gerar():
    PR.nova_base()   # cena vazia: sem o cubo da cena inicial nos GLBs
    prep = PR.cena('Preparação')
    props = PR.props(prep)
    feitas = []
    for spec in TP.TIPOS:
        nome = f'H{spec[0]:02}_{spec[1]}_{A.NOMES[spec[0]-1]}'
        if nome not in CASAS:
            continue
        for k in A.NIVEIS:
            A.NIVEIS[k].clear()
        s = PR.cena(nome)
        col, _ = A.casa(s.collection, spec, props)
        bpy.context.view_layer.update()
        for o in bpy.data.objects:
            try:
                o.select_set(False)
            except RuntimeError:
                pass
        PR.exportar(s, col, f'casas-q022/{nome}.glb')
        feitas.append(nome)
    print('Q022 feitas:', feitas)


gerar()
