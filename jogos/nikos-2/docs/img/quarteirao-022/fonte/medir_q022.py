"""Tabela de alturas das casas do quarteirão 022, medida nas malhas dos GLBs (não na escala declarada).
- piso: topo do piso térreo; porta: vão livre = altura do batente (peça vertical fina de madeira); portão do muro: batente que nasce no chão do lote;
- peitoril e topo da janela: montantes finos de madeira que começam acima de 0,6 u (térreo e sobrado);
- beiral: menor y de cada placa de telha grande (> 3 u²); cumeeira: maior y de todas as telhas (com a capa da cumeeira).
Uso: python -I medir_q022.py <pasta> <saida.json>"""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from medir2 import carregar, comps

def pecas(g, acc, filtro_no, filtro_mat):
    mats = [m['name'].lower() for m in g['materials']]
    P, I, o = [], [], 0
    for n in g['nodes']:
        if 'mesh' not in n or not filtro_no(n['name']): continue
        t = np.array(n.get('translation', [0, 0, 0]))
        for p in g['meshes'][n['mesh']]['primitives']:
            if not filtro_mat(mats[p['material']]): continue
            pos = acc(p['attributes']['POSITION']).astype(float) + t
            P.append(pos); I.append(acc(p['indices']).astype(np.int64) + o); o += len(pos)
    return comps(np.concatenate(P), np.concatenate(I)) if P else []

def medir(path):
    g, acc = carregar(path)
    mats = [m['name'].lower() for m in g['materials']]
    piso = .165   # piso do térreo do gerador (base 0,12 + 0,045); a ala alta da H03_C fica 0,30 acima
    madeira = pecas(g, acc, lambda s: s.startswith(('Alvenaria', 'Pavimento')), lambda m: 'madeira' in m)
    portas, portoes, janelas = set(), set(), set()
    for lo, hi in madeira:
        d = hi - lo; fina = max(d[0], d[2]) < .4
        if not fina: continue
        if lo[1] < .6 and 1.6 < d[1] < 2.8: (portoes if lo[1] < .08 else portas).add(round(d[1], 2))   # vão livre = altura do batente
        elif lo[1] > .6 and .4 < d[1] < 1.6: janelas.add((round(lo[1] - piso, 2), round(hi[1] - piso, 2)))   # do piso do térreo
    telhas = pecas(g, acc, lambda s: s.startswith('Cobert'), lambda m: 'telha' in m)
    placas = sorted({(round(lo[1], 2), round(hi[1], 2)) for lo, hi in telhas if (hi[0] - lo[0]) * (hi[2] - lo[2]) > 3})
    return dict(piso=round(piso, 2), porta_livre=sorted(portas), portao_muro=sorted(portoes), janelas=sorted(janelas),
                beirais=sorted({b for b, _ in placas}), cumeeira=round(max(hi[1] for _, hi in telhas), 2))   # inclui a capa da cumeeira

if __name__ == '__main__':
    res = {f[:-4]: medir(os.path.join(sys.argv[1], f)) for f in sorted(os.listdir(sys.argv[1])) if f.endswith('.glb')}
    for k, v in res.items(): print(k.ljust(22), v)
    if len(sys.argv) > 2: json.dump(res, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
