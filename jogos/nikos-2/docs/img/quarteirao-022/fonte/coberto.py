"""Área coberta (projeção das telhas no chão) de cada casa GLB, rasterizada a 0,1 u."""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from medir2 import carregar

def coberto(path, passo=0.1):
    g, acc = carregar(path)
    mats = [m.get('name', '') for m in g.get('materials', [])]
    tris = []
    for n in g['nodes']:
        if 'mesh' not in n: continue
        t = np.array(n.get('translation', [0, 0, 0]))
        for p in g['meshes'][n['mesh']]['primitives']:
            if 'telha' not in mats[p.get('material', 0)].lower(): continue
            pos = acc(p['attributes']['POSITION']).astype(np.float64) + t
            idx = acc(p['indices']).astype(np.int64).reshape(-1, 3)
            tris.append(pos[idx][:, :, [0, 2]])
    if not tris: return 0
    T = np.concatenate(tris)
    lo = T.reshape(-1, 2).min(0); hi = T.reshape(-1, 2).max(0)
    xs = np.arange(lo[0], hi[0], passo) + passo / 2; zs = np.arange(lo[1], hi[1], passo) + passo / 2
    X, Z = np.meshgrid(xs, zs); grade = np.zeros(X.shape, bool)
    for a, b, c in T:
        x0, x1 = min(a[0], b[0], c[0]), max(a[0], b[0], c[0]); z0, z1 = min(a[1], b[1], c[1]), max(a[1], b[1], c[1])
        i0, i1 = np.searchsorted(xs, x0), np.searchsorted(xs, x1); j0, j1 = np.searchsorted(zs, z0), np.searchsorted(zs, z1)
        if i1 <= i0 or j1 <= j0: continue
        sx, sz = X[j0:j1, i0:i1], Z[j0:j1, i0:i1]
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        l1 = ((b[1] - c[1]) * (sx - c[0]) + (c[0] - b[0]) * (sz - c[1])) / d
        l2 = ((c[1] - a[1]) * (sx - c[0]) + (a[0] - c[0]) * (sz - c[1])) / d
        grade[j0:j1, i0:i1] |= (l1 >= 0) & (l2 >= 0) & (l1 + l2 <= 1)
    return round(grade.sum() * passo * passo, 1)

if __name__ == '__main__':
    out = {}
    for pasta in sys.argv[1:]:
        for f in sorted(os.listdir(pasta)):
            if f.endswith('.glb'):
                out[os.path.basename(pasta.rstrip('/\\')) + '/' + f[:-4]] = coberto(os.path.join(pasta, f))
    json.dump(out, open(os.path.join(os.path.dirname(__file__), 'coberto.json'), 'w'), indent=1)
    for k, v in out.items(): print(k.ljust(34), v)
