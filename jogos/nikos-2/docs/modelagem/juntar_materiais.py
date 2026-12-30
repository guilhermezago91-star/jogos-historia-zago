# Junta os vários materiais de um GLB com esqueleto numa malha e numa imagem só (menos chamadas de desenho). Mantém ossos e animações (D-202).
# Uso: python docs/modelagem/juntar_materiais.py <entrada.glb> <saida.glb>
import sys, json, struct, io
import numpy as np
from PIL import Image
b = open(sys.argv[1], 'rb').read(); k = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + k]); bn = b[28 + k:]
CT = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def ler(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); n = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * n
    return np.lib.stride_tricks.as_strided(np.frombuffer(bn, np.uint8, offset=o), (a['count'], t.itemsize * n), (st, 1)).copy().view(t).reshape(a['count'], n)
def imagem(t):
    v = j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(bn[o:o + v['byteLength']])).convert('RGB')
srgb = lambda c: np.where(np.asarray(c) <= .0031308, np.asarray(c) * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
at = {q: [] for q in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')}; idx = []; base = 0
atlas = Image.new('RGB', (1024, 1024)); px, py, linha, grande = 0, 512, 256, 0; no_malha = next(i for i, n in enumerate(j['nodes']) if 'mesh' in n and 'skin' in n)
for p in j['meshes'][j['nodes'][no_malha]['mesh']]['primitives']:
    m = j['materials'][p['material']]; r = m.get('pbrMetallicRoughness', {}); cor = srgb(np.array(r.get('baseColorFactor', [1, 1, 1, 1])[:3])); A = p['attributes']; n = j['accessors'][A['POSITION']]['count']
    uv = ler(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((n, 2)); tri = ler(p['indices']).ravel().astype(np.uint32)
    im = imagem(r['baseColorTexture']['index']) if 'baseColorTexture' in r else Image.new('RGB', (8, 8), 'white')
    if 'COLOR_0' in A: print('aviso: cor por vértice ignorada em', m.get('name'))
    im = Image.fromarray(np.clip(np.array(im) * cor, 0, 255).astype(np.uint8)); faixa = uv.max(0) - uv.min(0); repete = (faixa > 1.02).any()
    if repete: print('repete', m.get('name'), uv.min(0).round(2), uv.max(0).round(2))
    if im.width > 256: im = im.resize((1024, 512)); caixa = (0, 0)
    else:
        lado = 16 if im.width <= 8 else 128; im = im.resize((lado, lado), Image.LANCZOS)
        if px + 128 > 1024: px = 0; py += 128
        caixa = (px, py); px += 128 if lado == 128 else 16
    atlas.paste(im, caixa); uv -= np.floor(uv.min(0)); uv = uv / np.maximum(np.ceil(uv.max(0) - 1e-3), 1) if repete else np.clip(uv, 0, 1); borda = .5
    uv = (np.array(caixa) + borda + uv * (np.array(im.size) - 2 * borda)) / 1024
    for q in at: at[q].append(uv.astype(np.float32) if q == 'TEXCOORD_0' else ler(A[q]))
    idx.append(tri + base); base += n
def acrescenta(P, N, UV, T, osso):
    """Peça nova presa a um osso só."""
    global base
    n = len(P); jn = np.zeros((n, 4), at['JOINTS_0'][0].dtype); jn[:, 0] = osso; w = np.zeros((n, 4), at['WEIGHTS_0'][0].dtype); w[:, 0] = 1 if w.dtype == np.float32 else np.iinfo(w.dtype).max
    for q, v in (('POSITION', P), ('NORMAL', N), ('TEXCOORD_0', UV)): at[q].append(np.asarray(v, np.float32))
    at['JOINTS_0'].append(jn); at['WEIGHTS_0'].append(w); idx.append(np.asarray(T, np.uint32).ravel() + base); base += n
if '--hoplita' in sys.argv:   # o modelo de origem perdeu a haste da lança e o miolo do escudo ao ser reduzido
    V = np.vstack(at['POSITION']); JT = np.vstack(at['JOINTS_0'])[np.arange(len(V)), np.vstack(at['WEIGHTS_0']).argmax(1)]
    ossos = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]; oD, oE = ossos.index('Hand_R'), next(ossos.index(o) for o in ('LowerArm_L',))
    print('por osso', {ossos[i]: (V[JT == i].min(0).round(2).tolist(), V[JT == i].max(0).round(2).tolist()) for i in (oD, oE, ossos.index('Hand_L'))})
    v = V[JT == oD]; alto = v[v[:, 1] > v[:, 1].max() - .28]; baixo = v[v[:, 1] < v[:, 1].min() + .10]; a, c = baixo.mean(0), alto.mean(0); a[1], c[1] = baixo[:, 1].min(), alto[:, 1].min() + .04; print('haste', a.round(2), c.round(2))
    pintura = Image.new('RGB', (128, 128), (118, 74, 40)); atlas.paste(pintura, (896, 896)); u_m = np.full((1, 2), 960 / 1024)
    ang = np.arange(8) * np.pi / 4; e = np.stack([np.cos(ang), 0 * ang, np.sin(ang)], 1); acrescenta(np.vstack([a + e * .017, c + e * .015]), np.vstack([e, e]), np.repeat(u_m, 16, 0), [t for i in range(8) for t in ((i, i + 8, (i + 1) % 8), ((i + 1) % 8, i + 8, (i + 1) % 8 + 8))], oD)
    oe = max((oE, ossos.index('Hand_L')), key=lambda i: np.ptp(V[JT == i], 0).max() if (JT == i).any() else 0); v = V[JT == oe]; cen = (v.max(0) + v.min(0)) / 2; q = v - cen; r = np.linalg.norm(q, axis=1); aro = v[r > r.max() * .86]; cen = (aro.max(0) + aro.min(0)) / 2
    _, _, vt = np.linalg.svd(aro - cen, full_matrices=False); nor = vt[2]; nor *= np.sign(nor.dot(cen - V.mean(0)) or 1); ex, ey = vt[0], np.cross(nor, vt[0]); R = np.linalg.norm(aro - cen, axis=1).max(); print('escudo', cen.round(2), 'normal', nor.round(2), 'raio', R.round(2))
    if abs(ex[1]) > abs(ey[1]): ex, ey = np.cross(ey, nor) * 0 + ey, ex
    if ey[1] < 0: ey = -ey
    from PIL import ImageDraw                                                    # escudo pintado: campo azul, faixa clara e sol de oito pontas
    e4 = Image.new('RGB', (512, 512), (38, 54, 88)); d = ImageDraw.Draw(e4)
    for q0, cor in ((250, (176, 126, 62)), (214, (226, 210, 172)), (196, (38, 54, 88))): d.ellipse((256 - q0, 256 - q0, 256 + q0, 256 + q0), fill=cor)
    pt = [(256 + np.sin(i * np.pi / 8) * (150 if i % 2 == 0 else 62), 256 - np.cos(i * np.pi / 8) * (150 if i % 2 == 0 else 62)) for i in range(16)]; d.polygon(pt, fill=(226, 210, 172)); d.ellipse((222, 222, 290, 290), fill=(160, 52, 38))
    atlas.paste(e4.resize((256, 256), Image.LANCZOS), (0, 768)); PV, NV, UV, TV = [], [], [], []; an = 24
    for lado in (1, -1):
        b0 = len(PV); PV.append(cen + nor * (.085 if lado > 0 else .070)); NV.append(nor * lado); UV.append((128 / 1024, 896 / 1024) if lado > 0 else tuple(u_m[0]))
        for f, h in ((.45, .072), (.8, .036), (.985, 0)):
            for i in range(an):
                t = i / an * 2 * np.pi; dr = ex * np.cos(t) + ey * np.sin(t); PV.append(cen + dr * R * f + nor * (h + (.004 if lado > 0 else -.010))); n_ = nor * lado + dr * f * .25; NV.append(n_ / np.linalg.norm(n_)); UV.append(((128 + 126 * f * np.cos(t)) / 1024, (896 - 126 * f * np.sin(t)) / 1024) if lado > 0 else tuple(u_m[0]))
        for i in range(an):
            k1 = (i + 1) % an; TV.append((b0, b0 + 1 + i, b0 + 1 + k1))
            for q in range(2): TV += [(b0 + 1 + q * an + i, b0 + 1 + (q + 1) * an + i, b0 + 1 + (q + 1) * an + k1), (b0 + 1 + q * an + i, b0 + 1 + (q + 1) * an + k1, b0 + 1 + q * an + k1)]
    acrescenta(PV, NV, UV, TV, oe)
blob = b''; views, acc = [], []
def view(d, alvo=None):
    global blob
    blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(d), **({'target': alvo} if alvo else {})}); blob += d; return len(views) - 1
def dado(a, tipo, alvo=None, mm=False, norm=False):
    ct = next(c for c, t in CT.items() if t == a.dtype.type); acc.append({'bufferView': view(a.tobytes(), alvo), 'componentType': ct, 'count': len(a), 'type': tipo, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(acc) - 1
TP = {'POSITION': 'VEC3', 'NORMAL': 'VEC3', 'TEXCOORD_0': 'VEC2', 'JOINTS_0': 'VEC4', 'WEIGHTS_0': 'VEC4'}
prim = {'attributes': {q: dado(np.vstack(l), TP[q], 34962, q == 'POSITION', q == 'WEIGHTS_0' and l[0].dtype != np.float32) for q, l in at.items()}, 'material': 0}; I = np.concatenate(idx); prim['indices'] = dado((I.astype(np.uint16) if base < 65536 else I)[:, None], 'SCALAR', 34963)
for s in j['skins']: s['inverseBindMatrices'] = dado(ler(s['inverseBindMatrices']), 'MAT4')
velho = {}
def anim(i):
    if i not in velho: a = ler(i); velho[i] = dado(a, j['accessors'][i]['type'], None, j['accessors'][i]['type'] == 'SCALAR')
    return velho[i]
for a in j['animations']:
    for s in a['samplers']: s['input'], s['output'] = anim(s['input']), anim(s['output'])
f = io.BytesIO(); atlas.save(f, 'JPEG', quality=88); iv = view(f.getvalue()); j['nodes'][no_malha]['mesh'] = 0
j['meshes'] = [{'name': 'unica', 'primitives': [prim]}]; j['materials'] = [{'name': 'unico', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': .1, 'roughnessFactor': .65}}]
j['textures'] = [{'source': 0}]; j['images'] = [{'bufferView': iv, 'mimeType': 'image/jpeg'}]; j.pop('samplers', None); j['accessors'], j['bufferViews'] = acc, views
for q in ('extensionsUsed', 'extensionsRequired'): j.pop(q, None)
blob += b'\0' * (-len(blob) % 4); j['buffers'] = [{'byteLength': len(blob)}]; t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(blob)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(blob), 0x004E4942) + blob); print(sys.argv[2], (28 + len(t) + len(blob)) // 1024, 'KB', len(I) // 3, 'tri')
