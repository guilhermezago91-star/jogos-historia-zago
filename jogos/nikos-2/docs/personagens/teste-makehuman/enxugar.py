# Tira de um GLB as peças que o jogo não usa naquele corpo. uso: python enxugar.py entrada.glb saida.glb prefixo_ou_peça ...
import sys, json, struct
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
fora = sys.argv[3:]; nos = J['nodes']; raiz = J['scenes'][0]['nodes']
fica = [i for i in raiz if not any(nos[i]['name'].startswith(p) for p in fora)]
assert all('children' not in nos[i] and 'mesh' in nos[i] for i in raiz) and 'skins' not in J
malhas, acs, vistas, novo = [], [], [], bytearray(); ma, mv = {}, {}
def vista(v):
    if v not in mv:
        q = dict(J['bufferViews'][v]); o = q.get('byteOffset', 0)
        while len(novo) % 4: novo.append(0)
        q['byteOffset'] = len(novo); novo.extend(B[o:o + q['byteLength']]); mv[v] = len(vistas); vistas.append(q)
    return mv[v]
def ac(a):
    if a not in ma: q = dict(J['accessors'][a]); q['bufferView'] = vista(q['bufferView']); ma[a] = len(acs); acs.append(q)
    return ma[a]
saida = []
for i in fica:
    no = dict(nos[i]); m = json.loads(json.dumps(J['meshes'][no['mesh']]))
    for p in m['primitives']:
        p['attributes'] = {k: ac(v) for k, v in p['attributes'].items()}
        if 'indices' in p: p['indices'] = ac(p['indices'])
    no['mesh'] = len(malhas); malhas.append(m); saida.append(no)
while len(novo) % 4: novo.append(0)
J.update(nodes=saida, meshes=malhas, accessors=acs, bufferViews=vistas, buffers=[{'byteLength': len(novo)}]); J['scenes'][0]['nodes'] = list(range(len(saida)))
t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(novo)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(novo), b'BIN\0') + bytes(novo))
print(sys.argv[2], len(raiz), '->', len(saida), 'peças', len(b) // 1024, '->', len(novo) // 1024, 'KB')
