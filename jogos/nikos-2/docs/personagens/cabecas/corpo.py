# Modela o corpo e a roupa de Nikos (teste da Fase 1), em T, sobre o esqueleto do UAL1_leve.glb.
# Rodar: blender -b --factory-startup -P corpo.py -- <esqueleto.npz>
# Saída: nikos-corpo.glb (3 malhas com pesos; índice do osso = ordem do esqueleto original).
# Eixos: x = lado (+x é a esquerda da pessoa), y = altura, z = frente. Metros.
import bpy, sys, os, json, struct, math
import numpy as np, openvdb
AQUI = os.path.dirname(os.path.abspath(__file__))
E = np.load(sys.argv[sys.argv.index('--') + 1]); NOMES = [str(n) for n in E['nomes']]; OS = {n: p for n, p in zip(NOMES, E['ossos'])}
F = np.float32

class P3:   # pontos da grade em três vetores
    def __init__(s, x, y, z): s.x, s.y, s.z = x, y, z
def elip(p, c, r):
    a, b, d = p.x - c[0], p.y - c[1], p.z - c[2]
    k0 = np.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); k1 = np.sqrt((a / r[0] ** 2) ** 2 + (b / r[1] ** 2) ** 2 + (d / r[2] ** 2) ** 2) + 1e-6
    return k0 * (k0 - 1) / k1
def caps(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ab = b - a; L = float(ab @ ab)
    t = np.clip(((p.x - a[0]) * ab[0] + (p.y - a[1]) * ab[1] + (p.z - a[2]) * ab[2]) / L, 0, 1)
    return np.sqrt((p.x - a[0] - t * ab[0]) ** 2 + (p.y - a[1] - t * ab[1]) ** 2 + (p.z - a[2] - t * ab[2]) ** 2) - (ra + (rb - ra) * t)
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def tira(a, b, k): h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a + (-b - a) * h + k * h * (1 - h)
def suave(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)

# ---------- corpo (metade esquerda, espelhada) ----------
def corpo(p):
    d = elip(p, (0, 1.29, -.020), (.160, .185, .098))
    d = une(d, elip(p, (0, 1.08, -.018), (.128, .17, .086)), .05)
    d = une(d, elip(p, (0, .94, -.022), (.150, .12, .100)), .05)
    d = une(d, elip(p, (.072, 1.335, .048), (.070, .050, .032)), .03)                      # peito
    d = une(d, caps(p, (.02, 1.500, -.035), (.185, 1.458, -.062), .042, .046), .04)        # trapézio
    d = une(d, caps(p, (0, 1.44, -.035), (0, 1.560, -.014), .062, .0475), .035)             # pescoço
    d = une(d, elip(p, (.205, 1.440, -.064), (.066, .057, .056)), .03)                     # ombro
    a = caps(p, (.20, 1.441, -.065), (.466, 1.441, -.070), .044, .0345)
    a = une(a, elip(p, (.325, 1.448, -.054), (.085, .038, .038)), .02); a = une(a, elip(p, (.330, 1.438, -.085), (.095, .034, .030)), .02)
    a = une(a, caps(p, (.466, 1.441, -.070), (.735, 1.441, -.066), .034, .0225), .02)
    a = une(a, elip(p, (.540, 1.443, -.068), (.085, .036, .039)), .02)
    d = une(d, a, .02)
    # mão: palma achatada, dedos seguindo os ossos
    m = elip(p, (.800, 1.438, -.068), (.066, .0175, .043)); m = une(m, caps(p, (.725, 1.441, -.066), (.790, 1.440, -.067), .0215, .020), .02)
    m = une(m, elip(p, (.785, 1.428, -.040), (.034, .0165, .020)), .012)
    for dedo, r0, r1 in (('index', .0102, .0080), ('middle', .0105, .0082), ('ring', .0100, .0078), ('pinky', .0088, .0068)):
        q = [OS[f'{dedo}_0{i}_l'] for i in (1, 2, 3)] + [OS[f'{dedo}_04_leaf_l']]
        q = [np.array([q[0][0] - .045, q[0][1], -.068 + (q[0][2] + .068) * .62])] + q; f = None
        for i in range(4):
            ra, rb = r0 + (r1 - r0) * i / 4, r0 + (r1 - r0) * (i + 1) / 4; c = caps(p, q[i], q[i + 1], ra, rb); f = c if f is None else une(f, c, .003)
        m = une(m, f, .005)
    q = [OS['thumb_01_l'], OS['thumb_02_l'], OS['thumb_03_l'], OS['thumb_04_leaf_l']]; f = None
    for i, (ra, rb) in enumerate(((.0165, .0125), (.0125, .0105), (.0105, .0085))): c = caps(p, q[i], q[i + 1], ra, rb); f = c if f is None else une(f, c, .004)
    m = une(m, f, .012); d = une(d, m, .012)
    # perna e pé
    g = caps(p, (.088, .900, -.008), (.089, .540, .000), .080, .050); g = une(g, elip(p, (.092, .74, .020), (.058, .16, .052)), .03)
    g = une(g, caps(p, (.089, .530, .000), (.089, .115, -.030), .046, .0285), .025)
    g = une(g, elip(p, (.091, .390, -.030), (.045, .105, .044)), .025); g = une(g, elip(p, (.089, .532, .030), (.033, .040, .026)), .018)
    g = une(g, elip(p, (.089, .078, -.032), (.0375, .022, .028)), .015)                    # tornozelo
    t = elip(p, (.089, .036, -.058), (.031, .036, .034)); t = une(t, caps(p, (.089, .062, -.020), (.091, .024, .115), .034, .020), .022)
    t = une(t, elip(p, (.090, .018, .100), (.043, .018, .050)), .015)
    for x, z0, z1, r in ((.064, .130, .188, .0135), (.085, .135, .190, .0095), (.101, .130, .180, .0090), (.115, .122, .166, .0085), (.127, .112, .150, .0080)):
        t = une(t, caps(p, (x * .6 + .036, .020, z0 - .03), (x, r * .95, z1 - r), r * 1.1, r), .004)
    g = une(g, t, .02); d = une(d, g, .03)
    return np.maximum(d, .001 - p.y)

# ---------- roupa ----------
def ang(p): return np.arctan2(p.x, p.z + .015)
def tronco(p, folga):   # volume liso do tecido, sem dobras
    y = p.y
    ks = [(.40, .205, .172), (.56, .196, .160), (.80, .176, .138), (.97, .163, .122), (1.03, .156, .116), (1.055, .140, .102), (1.085, .152, .114), (1.16, .160, .118), (1.28, .172, .120), (1.40, .176, .108), (1.47, .160, .086), (1.54, .10, .06)]
    Y, X, Z = np.array(ks).T; rx = np.interp(y, Y, X).astype(F) + folga; rz = np.interp(y, Y, Z).astype(F) + folga
    k = np.sqrt((p.x / rx) ** 2 + ((p.z + .015) / rz) ** 2) + 1e-6
    d = (k - 1) * np.minimum(rx, rz) * .9 + (k - 1) * np.abs(rx - rz) * .25
    d = np.maximum(d, y - 1.500 - folga)
    for l in (1, -1): d = une(d, caps(p, (l * .05, 1.478, -.045), (l * .205, 1.452, -.064), .052 + folga, .0585 + folga), .03)
    return d
def tunica(p):
    th = ang(p); y = p.y
    s = suave(1.02, .56, y); c = suave(1.085, 1.12, y) * suave(1.46, 1.30, y)
    dob = s * (.0125 * np.sin(11 * th + 1.1 * np.sin(2 * th)) + .0055 * np.sin(23 * th + 1.7)) + c * .0048 * np.sin(17 * th + 5 * (y - 1.1) * np.sin(th * 2))
    v = np.exp(-((p.x) / .085) ** 2) * suave(1.22, 1.44, y) * (p.z > 0)       # dobras em V no peito
    dob = dob + v * .0045 * np.sin((y + np.abs(p.x) * -.9) * 190)
    d = tronco(p, 0) - dob
    dentro = tronco(p, -.009) - dob
    d = np.maximum(d, -np.maximum(dentro, y - .93))                           # saia oca
    d = np.maximum(d, (.565 + .006 * np.sin(9 * th)) - y)                      # barra
    d = tira(d, elip(p, (0, 1.560, .012), (.088, .098, .105)), .012)          # decote
    return d
def manto(p):
    th = ang(p); y = p.y; x = p.x; diag = y - 1.15 * x                        # dobras correm do ombro esquerdo ao quadril direito
    alto = 1.115 + 1.45 * (x + .02) + .03 * np.cos(th) + .14 * suave(.07, .15, x)   # borda de cima, em diagonal
    beira = np.exp(-((alto - y) / .040) ** 2)                                  # rolo de tecido junto da borda
    s = suave(1.15, .50, y)
    dob = .0055 * np.sin(diag * 44 + 1.3 * np.sin(3 * th)) * (1 - .7 * s) + s * (.0125 * np.sin(9 * th + 1.5 * np.sin(th) + 4 * x) + .005 * np.sin(19 * th)) + .011 * beira
    fora = tronco(p, .024 + .008 * s) - dob; dentro = tronco(p, .014 + .008 * s) - dob * .9
    d = np.maximum(fora, -dentro)
    d = np.maximum(d, (y - alto) * .57)
    d = np.maximum(d, (.440 + .012 * np.sin(5 * th) - .03 * np.cos(th - 1.2)) - y)
    d = tira(d, elip(p, (-.005, 1.56, .0), (.092, .115, .115)), .010)
    return np.maximum(d, x - .205 - .25 * suave(1.20, 1.02, y))
def ponta(p):   # ponta do manto que cai do ombro esquerdo, na frente
    y = p.y; cx = .128 + .10 * (1.47 - y) * .25; larg = .052 + .05 * suave(1.45, .85, y)
    u = (p.x - cx) / larg; zf = np.interp(y, [.70, .97, 1.055, 1.16, 1.28, 1.38, 1.43, 1.47, 1.50, 1.53], [.158, .154, .148, .150, .146, .122, .092, .058, .030, -.010]).astype(F) - .30 * np.clip(p.x - .09, 0, 1) - 1.6 * np.clip(p.x - .13, 0, 1) ** 2 + .0065 * np.sin(u * 7.5)
    d = np.abs(p.z - zf) * .85 - .0075
    d = np.maximum(d, (np.abs(u) - 1) * larg); d = np.maximum(d, y - 1.530); return np.maximum(d, .80 + .10 * u * .5 - y)

def ombro(p):   # o manto passa por cima do ombro esquerdo e liga a frente às costas
    c = caps(p, (.05, 1.478, -.045), (.205, 1.452, -.064), .052, .0585); u = (p.x - .145) / .075
    c = c - .0045 * np.sin(u * 9 + 6 * p.z)
    d = np.maximum(c - .021, .009 - c); d = np.maximum(d, (np.abs(u) - 1) * .075); return np.maximum(d, 1.325 - p.y)

def malha(campo, cx, vox, espelha, alvo, nome, corta=None):
    (x0, x1), (y0, y1), (z0, z1) = cx
    xs = np.arange(0 if espelha else x0, x1, vox, F); ys = np.arange(y0, y1, vox, F); zs = np.arange(z0, z1, vox, F)
    D = np.empty((len(xs), len(ys), len(zs)), F)
    for i in range(0, len(xs), 24):
        X, Yy, Zz = np.meshgrid(xs[i:i + 24], ys, zs, indexing='ij'); D[i:i + 24] = campo(P3(X, Yy, Zz))
    ox = xs[0]
    if espelha: D = np.concatenate([D[:0:-1], D], 0); ox = -xs[-1]
    g = openvdb.FloatGrid(1.0); g.copyFromArray(np.clip(D / vox, -3, 3)); pts, tri, quad = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    pts = pts * vox + np.array([ox, y0, z0]); fs = [list(map(int, f)) for f in tri] + [list(map(int, f)) for f in quad]
    me = bpy.data.meshes.new(nome); me.from_pydata(pts.tolist(), [], fs); me.validate(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 2; bpy.ops.object.modifier_apply(modifier='s')
    t = o.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
    if corta is not None:     # tira o que a roupa esconde
        import bmesh
        b = bmesh.new(); b.from_mesh(o.data); V = np.array([v.co[:] for v in b.verts]); e = corta(V); b.faces.ensure_lookup_table()
        bmesh.ops.delete(b, geom=[f for f in b.faces if all(e[v.index] for v in f.verts)], context='FACES'); b.to_mesh(o.data); b.free()
    n = len(o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, alvo / n); bpy.ops.object.modifier_apply(modifier='d')
    me = o.data; V = np.array([v.co[:] for v in me.vertices]); T = np.array([f.vertices[:] for f in me.polygons])
    # orientação e normais suaves
    a = V[T]; N = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); vol = np.einsum('ij,ij->', a[:, 0], N)
    if vol < 0 and corta is None: T = T[:, ::-1]; N = -N
    c = a.mean(1); eps = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12) * .003; q = c + eps; w = c - eps
    s = campo(P3(*( (np.abs(q[:, 0]) if espelha else q[:, 0]), q[:, 1], q[:, 2]))) - campo(P3(*((np.abs(w[:, 0]) if espelha else w[:, 0]), w[:, 1], w[:, 2])))
    if np.sum(s) < 0: T = T[:, ::-1]; N = -N
    VN = np.zeros_like(V); [np.add.at(VN, T[:, i], N) for i in range(3)]; VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-12
    print('MALHA', nome, n, '->', len(T), 'triangulos'); return V, T, VN

# ---------- pesos ----------
def dseg(V, a, b):
    ab = b - a; t = np.clip((V - a) @ ab / max(ab @ ab, 1e-9), 0, 1); return np.linalg.norm(V - a - t[:, None] * ab, axis=1)
SEG = [('pelvis', 'spine_01', .11), ('spine_01', 'spine_02', .115), ('spine_02', 'spine_03', .13), ('spine_03', 'neck_01', .12), ('neck_01', 'Head', .055)]
for l in 'lr':
    SEG += [(f'upperarm_{l}', f'lowerarm_{l}', .045), (f'lowerarm_{l}', f'hand_{l}', .036), (f'hand_{l}', f'middle_01_{l}', .030), (f'thigh_{l}', f'calf_{l}', .070), (f'calf_{l}', f'foot_{l}', .045), (f'foot_{l}', f'ball_{l}', .034), (f'ball_{l}', f'ball_leaf_{l}', .022)]
    for d in ('index', 'middle', 'ring', 'pinky', 'thumb'): SEG += [(f'{d}_01_{l}', f'{d}_02_{l}', .012), (f'{d}_02_{l}', f'{d}_03_{l}', .011), (f'{d}_03_{l}', f'{d}_04_leaf_{l}', .010)]
def pesos_corpo(V, sharp=7.0):
    W = np.full((len(V), len(NOMES)), -1e9)
    for a, b, r in SEG:
        q = dseg(V, OS[a], OS[b]) / r
        if a.endswith('_l'): q = q + np.where(V[:, 0] < -.005, 9, 0)
        if a.endswith('_r'): q = q + np.where(V[:, 0] > .005, 9, 0)
        W[:, NOMES.index(a)] = -sharp * q
    W = np.exp(W - W.max(1, keepdims=True))
    for l, s in (('l', 1), ('r', -1)):   # clavícula leva parte do ombro
        k = suave(.05, .16, V[:, 0] * s) * suave(1.33, 1.43, V[:, 1]) * .75; t = W[:, NOMES.index('spine_03')] + W[:, NOMES.index('spine_02')] * .3
        W[:, NOMES.index('clavicle_' + l)] = t * k; W[:, NOMES.index('spine_03')] *= 1 - k
    return W / W.sum(1, keepdims=True)
def pesos_pano(V):
    W = pesos_corpo(V, 5.0); ix = NOMES.index
    for l in 'lr':    # tecido não segue antebraço, mão, canela nem pé
        for n in NOMES:
            if n.endswith('_' + l) and not n.startswith(('clavicle', 'upperarm', 'thigh')): W[:, ix(n)] = 0
        W[:, ix('thigh_' + l)] = 0
        W[:, ix('upperarm_' + l)] *= suave(.15, .25, np.abs(V[:, 0])) * .85
    W += 1e-6 * (np.arange(len(NOMES)) == ix('spine_02')); W /= W.sum(1, keepdims=True)
    t = suave(1.00, .74, V[:, 1]) * .97; e = suave(-.085, .085, V[:, 0]); baixo = suave(1.06, .94, V[:, 1])
    W *= (1 - baixo)[:, None]; W[:, ix('pelvis')] += baixo * (1 - t); W[:, ix('thigh_l')] += baixo * t * e; W[:, ix('thigh_r')] += baixo * t * (1 - e)
    return W / W.sum(1, keepdims=True)

# ---------- cores ----------
rgb = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255
def mancha(V, c, r): q = V.copy(); q[:, 0] = np.abs(q[:, 0]); return np.exp(-np.sum(((q - np.array(c)) / np.array(r)) ** 2, 1))
def cor_pele(V, N):
    c = np.tile(rgb(0xc08a62), (len(V), 1)); verm = np.array([1.0, .80, .74]); k = np.zeros(len(V))
    for ct, r, f in (((.089, .535, .05), (.05, .05, .04), .5), ((.466, 1.441, -.105), (.05, .04, .03), .5), ((.865, 1.45, -.07), (.03, .02, .05), .45), ((.95, 1.44, -.07), (.03, .03, .06), .35), ((.09, .01, .17), (.06, .03, .04), .5), ((.089, .03, -.085), (.04, .04, .03), .45)): k = np.maximum(k, f * mancha(V, ct, r))
    return c * (1 - k[:, None] * (1 - verm))
def cor_pano(V, hexa, campo, escuro):   # vale da dobra mais escuro
    b = rgb(hexa); l = b @ [.3, .59, .11]; b = b * .82 + l * .18; liso = campo(P3(V[:, 0], V[:, 1], V[:, 2])); u = np.clip(liso / .014 - .9, -1.6, 0)
    return np.clip(b * (1 + u * escuro)[:, None], 0, 1)

def escrever(caminho, malhas):
    B = b''; J = dict(asset=dict(version='2.0', generator='corpo.py (Nikos 2.0)'), scene=0, scenes=[dict(nodes=list(range(len(malhas))))], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[])
    J['extras'] = dict(ossos=NOMES)
    def ac(a, ct, tp, alvo, mm=False, norm=False):
        nonlocal B
        B += b'\0' * (-len(B) % 4); J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=a.nbytes, target=alvo)); B += a.tobytes()
        x = dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=tp)
        if mm: x.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        if norm: x['normalized'] = True
        J['accessors'].append(x); return len(J['accessors']) - 1
    for i, (nome, V, T, N, C, W, rug) in enumerate(malhas):
        o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True)
        at = dict(POSITION=ac(V.astype('<f4'), 5126, 'VEC3', 34962, True), NORMAL=ac(N.astype('<f4'), 5126, 'VEC3', 34962), COLOR_0=ac(np.c_[C, np.ones(len(C))].astype('<f4'), 5126, 'VEC4', 34962), JOINTS_0=ac(o.astype('u1'), 5121, 'VEC4', 34962), WEIGHTS_0=ac(w.astype('<f4'), 5126, 'VEC4', 34962))
        J['materials'].append(dict(name=nome, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=rug)))
        J['meshes'].append(dict(name=nome, primitives=[dict(attributes=at, indices=ac(T.astype('<u4').ravel(), 5125, 'SCALAR', 34963), material=i)])); J['nodes'].append(dict(name=nome, mesh=i))
    B += b'\0' * (-len(B) % 4); J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4)
    open(caminho, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + B)
    print('GLB', os.path.getsize(caminho))

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    esconde = lambda V: (np.abs(V[:, 0]) < .208) & (V[:, 1] > .80) & ~((np.abs(V[:, 0]) < .115) & (V[:, 1] > 1.40))
    V1, T1, N1 = malha(corpo, ((0, 1.0), (-.02, 1.62), (-.20, .24)), .0038, True, 6500, 'pele', esconde)
    cx = ((-.30, .30), (.36, 1.60), (-.24, .24))
    coberto = lambda V: V[:, 1] < 1.115 + 1.45 * (V[:, 0] + .02) + .03 * np.cos(np.arctan2(V[:, 0], V[:, 2] + .015)) - .055   # túnica escondida pelo manto
    V2, T2, N2 = malha(tunica, cx, .0040, False, 4200, 'tunica', coberto)
    mm = lambda p: une(une(manto(p), ponta(p), .010), ombro(p), .030)
    V3, T3, N3 = malha(mm, cx, .0040, False, 5200, 'manto')
    # cinto: tubo em volta da cintura
    U, K = 40, 6; V4, T4, C4 = [], [], []
    for i in range(U):
        t = 2 * math.pi * i / U
        for k in range(K): a = 2 * math.pi * k / K; V4.append([math.sin(t) * (.1445 + .006 * math.cos(a)), 1.057 + .011 * math.sin(a), -.015 + math.cos(t) * (.1065 + .006 * math.cos(a))]); T4 += [[i * K + k, ((i + 1) % U) * K + k, ((i + 1) % U) * K + (k + 1) % K], [i * K + k, ((i + 1) % U) * K + (k + 1) % K, i * K + (k + 1) % K]]
    V4 = np.array(V4); T4 = np.array(T4); ct = np.c_[V4[:, 0] * .96, np.full(len(V4), 1.057), -.015 + (V4[:, 2] + .015) * .95]; N4 = V4 - ct; N4 /= np.linalg.norm(N4, axis=1, keepdims=True)
    a = V4[T4];
    if np.einsum('ij,ij->', np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), N4[T4].mean(1)) < 0: T4 = T4[:, ::-1]
    T2 = np.concatenate([T2, T4 + len(V2)]); c2 = np.concatenate([cor_pano(V2, 0xf2ead9, lambda p: tronco(p, 0), .20), np.tile(rgb(0x6b4a2e), (len(V4), 1))]); w2 = np.concatenate([pesos_pano(V2), pesos_pano(V4)])
    escrever(os.path.join(AQUI, 'nikos-corpo.glb'), [('pele', V1, T1, N1, cor_pele(V1, N1), pesos_corpo(V1), .62), ('tunica', np.concatenate([V2, V4]), T2, np.concatenate([N2, N4]), c2, w2, .95), ('manto', V3, T3, N3, cor_pano(V3, 0x8c3b2a, lambda p: tronco(p, .022), .26), pesos_pano(V3), .95)])
    print('FIM')
