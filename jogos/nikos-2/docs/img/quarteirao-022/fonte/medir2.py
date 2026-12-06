"""Medidas arquitetônicas efetivas de casas GLB (sem confiar em escala declarada).
Por material: piso (topo do chão), beiral (menor y das telhas), cumeeira (maior y das telhas), topo das paredes.
Portas/janelas: componentes conexos das malhas de madeira; porta = peça alta e fina que toca o chão; janela = peça que começa acima de 0,6 u.
Uso: python -I medir2.py <pasta> [...]"""
import json, struct, sys, os
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def carregar(path):
    b = open(path, 'rb').read()
    ln = struct.unpack_from('<I', b, 12)[0]
    g = json.loads(b[20:20 + ln])
    off = 20 + ln
    blen = struct.unpack_from('<I', b, off)[0]
    binr = b[off + 8: off + 8 + blen]
    def acc(i):
        a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
        st = bv.get('byteStride'); dt = CT[a['componentType']]; n = NC[a['type']]
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        if st and st != np.dtype(dt).itemsize * n:
            raw = np.frombuffer(binr, dtype=np.uint8, count=st * a['count'], offset=o).reshape(a['count'], st)
            return raw[:, :np.dtype(dt).itemsize * n].copy().view(dt).reshape(a['count'], n)
        return np.frombuffer(binr, dtype=dt, count=a['count'] * n, offset=o).reshape(a['count'], n) if n > 1 else np.frombuffer(binr, dtype=dt, count=a['count'], offset=o)
    return g, acc

def comps(pos, idx):
    # união-busca por vértices que compartilham triângulo; também une vértices de mesma posição
    n = len(pos); par = np.arange(n)
    def f(a):
        while par[a] != a:
            par[a] = par[par[a]]; a = par[a]
        return a
    key = {}
    for i, p in enumerate(np.round(pos, 4).tolist()):
        k = tuple(p)
        if k in key:
            ra, rb = f(i), f(key[k])
            if ra != rb: par[ra] = rb
        else: key[k] = i
    t = idx.reshape(-1, 3)
    for a, b2, c in t.tolist():
        ra, rb, rc = f(a), f(b2), f(c)
        if ra != rb: par[ra] = rb
        rc = f(c); rb = f(b2)
        if rc != rb: par[rc] = rb
    roots = np.array([f(i) for i in range(n)])
    out = []
    for r in np.unique(roots):
        P = pos[roots == r]; out.append((P.min(0), P.max(0)))
    return out

def medir(path):
    g, acc = carregar(path)
    mats = [m.get('name', '') for m in g.get('materials', [])]
    tri = 0; por = {}; madeira = []; allmin = np.array([1e9] * 3); allmax = -allmin
    for n in g['nodes']:
        if 'mesh' not in n: continue
        t = np.array(n.get('translation', [0, 0, 0]))
        for p in g['meshes'][n['mesh']]['primitives']:
            pos = acc(p['attributes']['POSITION']).astype(np.float64) + t
            idx = acc(p['indices']).astype(np.int64)
            tri += len(idx) // 3
            m = mats[p.get('material', 0)] if mats else ''
            lo, hi = pos.min(0), pos.max(0)
            allmin = np.minimum(allmin, lo); allmax = np.maximum(allmax, hi)
            por.setdefault(m, [lo, hi])
            por[m] = [np.minimum(por[m][0], lo), np.maximum(por[m][1], hi)]
            if 'madeira' in m.lower() and g['meshes'][n['mesh']].get('name', '').lower().startswith('alvenaria'):
                madeira += comps(pos, idx)
    telhas = [v for k, v in por.items() if 'telha' in k.lower()]
    piso = max([v[1][1] for k, v in por.items() if 'piso' in k.lower()] or [0])
    paredes = [v for k, v in por.items() if 'reboco' in k.lower() or 'adobe' in k.lower()]
    portas, janelas = [], []
    for lo, hi in madeira:
        d = hi - lo; esp = min(d[0], d[2]); larg = max(d[0], d[2])
        if d[1] > 1.6 and lo[1] < 0.6 and esp < 0.35 and larg > 0.5: portas.append((round(lo[1], 2), round(hi[1], 2), round(larg, 2)))
        elif lo[1] > 0.6 and d[1] > 0.4 and d[1] < 1.6 and esp < 0.35 and larg < 1.6 and larg > 0.3: janelas.append((round(lo[1], 2), round(hi[1], 2), round(larg, 2)))
    return dict(tri=tri, L=round(allmax[0] - allmin[0], 2), P=round(allmax[2] - allmin[2], 2), H=round(allmax[1], 2),
                piso=round(piso, 2), beiral=round(min(v[0][1] for v in telhas), 2) if telhas else None,
                cumeeira=round(max(v[1][1] for v in telhas), 2) if telhas else None,
                parede_topo=round(max(v[1][1] for v in paredes), 2) if paredes else None,
                portas=sorted(set(portas))[:6], janelas=sorted(set(janelas))[:6])

if __name__ == '__main__':
    out = {}
    for pasta in sys.argv[1:]:
        for f in sorted(os.listdir(pasta)):
            if f.endswith('.glb'):
                try: out[os.path.basename(pasta.rstrip('/\\')) + '/' + f[:-4]] = medir(os.path.join(pasta, f))
                except Exception as e: out[f] = {'erro': repr(e)}
    json.dump(out, open(sys.argv[0].replace('medir2.py', 'medidas.json'), 'w'), indent=1)
    for k, v in out.items():
        print(k[:34].ljust(34), {kk: vv for kk, vv in v.items()})
