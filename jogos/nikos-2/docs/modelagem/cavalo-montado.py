# Gera modelos/jogo/animais/cavalo.glb: cavalo com cavaleiro ateniense, com esqueleto e as animações Idle e Walk (D-201).
# Modelo próprio, sem malha nem textura de terceiros. A forma do cavalo parte da do cavalo de bronze (cavalo-troia.py), sem tábuas nem guerreiros.
# Época: sem sela e sem estribo (só um pano no dorso), rédeas, chapéu de aba larga (pétaso) e manto curto (clâmide), como no friso do Partenon e em Xenofonte.
# Uso: blender --background --factory-startup --python docs/modelagem/cavalo-montado.py -- <pasta de trabalho> <saida.glb>
# Eixos no Blender: olha para -Y (vira +Z no Three.js), Z = altura, cascos em z=0.
import os, json, struct
aqui = os.path.dirname(os.path.abspath(__file__)); ler = lambda n: open(os.path.join(aqui, n), encoding='utf-8').read()
corte = lambda a, b, f: f[f.index(a):f.index(b)]
fonte = ler('tiranicidas.py').replace('VOXEL = 0.006 if RAPIDO else 0.0028', 'VOXEL = 0.012')
exec(corte('import bpy', '# ------------------------------------------------------------------ as duas figuras', fonte))
exec(corte('def suaviza', 'def zeus', ler('zeus-eleutherios.py')))
E_ = .58                                   # do molde (3,5 de altura) para um cavalo grego: cernelha a 1,3 u


def cavalo():
    C = Campo((-.75, -2.06, -.03), (.75, 1.60, 3.62))
    fonte = ler('cavalo-troia.py')
    corpo = corte("    # ---------- tronco, ancas", "    # juntas de tábuas", fonte)
    a, b = corpo.index('    # cabresto'), corpo.index('    # crina aparada'); corpo = corpo[:a] + corpo[b:]
    exec('if 1:\n' + corpo, {**globals(), 'C': C, 'E': C.elip}); C.D[:, :, :max(1, int((0 - C.lo[2]) / VOXEL))] = .2
    # rédeas e cabeçada finas
    for pts in ([(0, -1.665, 2.94), (.125, -1.66, 2.84), (.095, -1.62, 2.70), (0, -1.60, 2.665), (-.095, -1.62, 2.70), (-.125, -1.66, 2.84), (0, -1.665, 2.94)],):
        C.fio(suaviza([v(*p) for p in pts], 5), .016, k=.004)
    return C.malha('cavalo_denso')


def cavaleiro():
    global VOXEL
    VOXEL = .007; C = Campo((-.55, -.62, .60), (.55, .55, 2.40)); E = C.elip
    pel, tor = Quadro((0, .02, 1.37), 0), Quadro((0, -.01, 1.83), 0)
    E((0, .03, 1.36), (.19, .16, .13), k=.05); E((0, .01, 1.55), (.155, .115, .20), k=.07); E((0, 0, 1.73), (.185, .120, .15), k=.07)
    for s in (1, -1):
        E((s * .185, 0, 1.79), (.075, .070, .070), k=.04)
        q, j, t = v(s * .12, -.02, 1.34), v(s * .315, -.30, 1.17), v(s * .325, -.13, .79)
        C.cone(q, j, .105, .068, k=.05); C.cone(j, t, .062, .040, k=.03); E(j + (t - j) * .3 + v(0, .025, 0), (.050, .058, .095), k=.03)
        C.cone(t + v(0, .02, -.03), t + v(s * .02, -.17, -.075), .044, .032, k=.03)
        o, m = v(s * .20, .0, 1.77), v(s * .07, -.40, 1.50); c = ik(o, m, .29, .26, v(s * .7, .3, -.6))
        C.cone(o, c, .055, .043, k=.03); C.cone(c, m, .042, .030, k=.015); E(m, (.036, .046, .040), k=.012)
        C.cone(q + v(0, 0, .03), q + (j - q) * .72 + v(0, 0, .02), .118, .098, k=.03)                          # túnica sobre a coxa
    # clâmide: pano nas costas, preso no ombro direito, com pregas
    for i in range(15):
        a = -1.25 + i * .18; x, y = math.sin(a) * .215, math.cos(a) * .15
        C.fio([v(x * .75, y * .7, 1.87), v(x * 1.05, y * 1.05 + .01, 1.70), v(x * 1.25, y * 1.45 + .03, 1.45), v(x * 1.45, y * 1.9 + .05, 1.27)], [.030, .032, .036, .030], k=.03)
    C.fio([v(-.17, -.03, 1.88), v(-.05, -.115, 1.86), v(.10, -.10, 1.87), v(.20, 0, 1.86)], .030, k=.03); E((-.165, -.075, 1.875), (.022, .014, .022), k=.004)
    H = Quadro((0, -.035, 2.055), 0, inclina=-3); cabeca(C, H, v(0, 0, 1.90), False)
    # pétaso: chapéu de feltro de aba larga
    E(H.p(0, -.01, .085), (.205, .215, .014), H.R, k=.012); E(H.p(0, -.01, .115), (.100, .112, .062), H.R, k=.03)
    return C.malha('cavaleiro_denso')


def reduz(ob, tris):
    bpy.context.view_layer.objects.active = ob; m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / sum(len(p.vertices) - 2 for p in ob.data.polygons)
    bpy.ops.object.modifier_apply(modifier='d'); me = ob.data; me.calc_loop_triangles()
    co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); n = np.zeros_like(co); me.vertices.foreach_get('normal', n)
    t = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t)
    return co.reshape(-1, 3), n.reshape(-1, 3), t


bpy.ops.wm.read_factory_settings(use_empty=True)
hc, hn, ht = reduz(cavalo(), 5200); rc, rn, rt = reduz(cavaleiro(), 3800)

# ------------------------------------------------------------------ cores (sRGB)
PELO, ESCURO, CASCO, FOCINHO, PANO, BARRA = (.50, .27, .13), (.10, .065, .045), (.17, .13, .10), (.24, .14, .09), (.60, .20, .14), (.88, .74, .42)
def mistura(a, b, t): t = np.clip(t, 0, 1)[:, None]; return a * (1 - t) + np.array(b) * t
x, y, z = hc.T; cor = np.tile(PELO, (len(hc), 1)).astype(float)
cor *= (1 + .16 * np.clip((z - 1.6) / .7, -1, 1) + .05 * np.sin(y * 5 + x * 7))[:, None]
perna = (z < 1.35); cor = np.where(perna[:, None], mistura(cor, ESCURO, (1.05 - z) / .35), cor); cor[z < .13] = CASCO
cor = mistura(cor, FOCINHO, np.where((y < -1.5) & (z > 2.4), (-y - 1.62) / .16, 0))
crina = (np.abs(x) < .075) & (z > 2.22) & (y < -.38) & (y > (-1.33 - .2 * (z > 3.2))) & ((z - 2.26) > (-.42 - y) * 1.02 + .02); cor[crina] = ESCURO
cor[(y > 1.16) & (z < 2.12)] = ESCURO
for s in (1, -1): cor[np.linalg.norm(hc - v(s * .122, -1.485, 3.072), axis=1) < .046] = (.03, .02, .02)
pano = (z > 1.55) & (np.abs(y - .06) < .44) & (np.abs(x) < .6); cor[pano] = PANO
X, Y, Z = rc.T; PELE = (.76, .54, .38); cr = np.tile(PELE, (len(rc), 1)).astype(float)
def perto(p, r): return np.linalg.norm(rc - v(*p), axis=1) < r
tun = (Z < 1.86) & (Z > 1.20) & (np.abs(X) < .24) & ~((np.abs(X) > .19) & (Y < -.1) & (Z < 1.5)); braco = (np.abs(X) > .20) & (Z < 1.74) & (Z > 1.40) & (Y < .06)
braco |= (Y < -.15) & (Z > 1.40) & (Z < 1.72); tun |= (Z < 1.45) & (Z > 1.17) & (Y > -.23) & (np.abs(X) < .29); cr[tun & ~braco] = (.90, .85, .74)
manto = ((Y > .045) & (Z > 1.22) & (Z < 1.92)) | ((Z > 1.825) & (Z < 1.92) & (Y > -.16)); cr[manto] = (.20, .30, .42); cr[manto & (Z < 1.30)] = (.80, .72, .55)
cr[Z < .84] = (.36, .22, .13); cr[(Z > 1.99) & (Y > .035) & (Z < 2.17)] = (.17, .11, .08); cr[(Z > 2.07) & (np.abs(X) > .07)] = (.17, .11, .08); cr[Z > 2.115] = (.66, .52, .33)
hc = hc * E_; co, no, co_cor = np.vstack([hc, rc]), np.vstack([hn, rn]), np.vstack([cor, cr]); tri = np.concatenate([ht, rt + len(hc)])

# ------------------------------------------------------------------ esqueleto: juntas no molde (x, y, z) e o pai
J = {'corpo': ((0, 0, 1.76), None), 'pescoco': ((0, -.72, 2.05), 'corpo'), 'cabeca': ((0, -1.26, 3.02), 'pescoco'), 'cauda': ((0, 1.14, 2.06), 'corpo'), 'cavaleiro': ((0, .03, 2.30), 'corpo')}
for l, s, p in (('E', 1, -.10), ('D', -1, .06)):
    J['f1' + l] = ((s * .23, -.70, 1.62), 'corpo'); J['f2' + l] = ((s * .255, -.70 + p, .84), 'f1' + l); J['f3' + l] = ((s * .25, -.67 + p, .29), 'f2' + l)
for l, s, p in (('E', 1, .08), ('D', -1, -.07)):
    J['t1' + l] = ((s * .23, .68, 1.70), 'corpo'); J['t2' + l] = ((s * .28, .54 + p * .4, 1.34), 't1' + l); J['t3' + l] = ((s * .265, .90 + p, .87), 't2' + l); J['t4' + l] = ((s * .26, .82 + p, .30), 't3' + l)
nomes = list(J); idx = {n: i for i, n in enumerate(nomes)}; P = np.array([J[n][0] for n in nomes], float) * E_
W = np.zeros((len(co), len(nomes))); m = hc / E_; x, y, z = m.T; nh = len(hc); D_ = lambda a, b, q: np.clip((q - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((q - a) / (b - a), 0, 1))
W[:nh, 0] = 1
def passa(de, para, f): t = W[:nh, idx[de]] * f; W[:nh, idx[de]] -= t; W[:nh, idx[para]] += t
frente = (y < 0) & (z < 1.9); tras = (y > .25) & (y < 1.18) & (z < 2.0)
for l, s in (('E', 1), ('D', -1)):
    lado = D_(.02, .14, x * s); f = lado * frente
    passa('corpo', 'f1' + l, f * D_(1.72, 1.30, z) * D_(-.25, -.45, y)); passa('f1' + l, 'f2' + l, D_(.92, .76, z)); passa('f2' + l, 'f3' + l, D_(.34, .24, z))
    passa('corpo', 't1' + l, lado * tras * D_(1.88, 1.40, z)); passa('t1' + l, 't2' + l, D_(1.44, 1.22, z)); passa('t2' + l, 't3' + l, D_(.95, .80, z)); passa('t3' + l, 't4' + l, D_(.35, .25, z))
passa('corpo', 'cauda', ((y > 1.10) & (z < 2.15)) * D_(1.10, 1.24, y))
passa('corpo', 'pescoco', (y < -.4) * D_(-.05, .35, (z - 2.0) * .6 - (y + .72) * .6)); passa('pescoco', 'cabeca', (y < -1.0) * D_(2.78, 3.02, z + (-y - 1.24) * .9))
W[nh:, idx['cavaleiro']] = 1
ordem = np.argsort(-W, 1)[:, :4]; peso = np.take_along_axis(W, ordem, 1); peso /= peso.sum(1, keepdims=True); ordem[peso == 0] = 0

# ------------------------------------------------------------------ animações: giros em torno do eixo x (positivo leva o casco para trás)
N = 24
def ciclo(fase, u):
    """u 0..1: apoio em 62% do passo (vai da frente para trás em linha reta), depois o casco sobe e volta."""
    t = (u + fase) % 1
    if t < .62: return -1 + 2 * t / .62, 0
    q = (t - .62) / .38; return 1 - 2 * (q * q * (3 - 2 * q)), math.sin(q * math.pi)
def passo(u):
    g = {}; s = math.sin
    for l, ff, ft in (('E', .25, .0), ('D', .75, .5)):
        a, d = ciclo(ff, u); g['f1' + l] = .33 * a - .06 * d; g['f2' + l] = .95 * d; g['f3' + l] = .55 * d - .10 * (1 - d) * max(a, 0)
        a, d = ciclo(ft, u); g['t1' + l] = .32 * a - .22 * d; g['t2' + l] = .62 * d; g['t3' + l] = -.62 * d; g['t4' + l] = .50 * d
    w = 4 * math.pi * u; g['pescoco'] = .055 * s(w + .6); g['cabeca'] = -.03 * s(w + .2); g['cauda'] = -.10 + .05 * s(w); g['cavaleiro'] = .035 * s(w + 1.2)
    return g, .012 * s(w)
def quieto(u):
    s = math.sin(2 * math.pi * u); return {'pescoco': .06 + .07 * s, 'cabeca': .05 * math.sin(2 * math.pi * u + 1), 'cauda': .10 * math.sin(4 * math.pi * u), 'cavaleiro': .012 * s, 't2D': .10, 't3D': -.16, 't4D': .12}, .003 * s

# ------------------------------------------------------------------ GLB escrito aqui mesmo: (x, y, z) -> (x, z, -y)
T3 = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); blob = b''; views, acc = [], []
def dado(a, comp, tipo, alvo=None, mm=False):
    global blob
    blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, **({'target': alvo} if alvo else {})}); blob += a.tobytes()
    acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': tipo, **({'min': np.atleast_1d(a.min(0)).tolist(), 'max': np.atleast_1d(a.max(0)).tolist()} if mm else {})}); return len(acc) - 1
f4 = lambda a: np.ascontiguousarray(a, np.float32); lin = np.where(co_cor <= .04045, co_cor / 12.92, ((np.clip(co_cor, 0, 1) + .055) / 1.055) ** 2.4)
at = {'POSITION': dado(f4(T3(co)), 5126, 'VEC3', 34962, True), 'NORMAL': dado(f4(T3(no)), 5126, 'VEC3', 34962), 'COLOR_0': dado(f4(np.c_[lin, np.ones(len(lin))]), 5126, 'VEC4', 34962),
      'JOINTS_0': dado(ordem.astype(np.uint8), 5121, 'VEC4', 34962), 'WEIGHTS_0': dado(f4(peso), 5126, 'VEC4', 34962)}
ind = dado(tri.astype(np.uint16), 5123, 'SCALAR', 34963); P3 = T3(P); inv = np.tile(np.eye(4), (len(nomes), 1, 1)); inv[:, 3, :3] = -P3
nos = []
for i, n in enumerate(nomes):
    pai = J[n][1]; filhos = [idx[k] for k in nomes if J[k][1] == n]; nos.append({'name': n, 'translation': (P3[i] - (P3[idx[pai]] if pai else 0)).tolist(), **({'children': filhos} if filhos else {})})
nos += [{'name': 'cavalo', 'mesh': 0, 'skin': 0}, {'name': 'raiz', 'children': [0, len(nomes)]}]
def anima(nome, dur, f):
    tempo = dado(f4(np.linspace(0, dur, N + 1)), 5126, 'SCALAR', None, True); q = {n: [] for n in nomes}; alt = []
    for k in range(N + 1):
        g, h = f((k % N) / N); alt.append(P3[0] + v(0, h, 0))
        for n in nomes: a = g.get(n, 0) / 2; q[n].append((math.sin(a), 0, 0, math.cos(a)))
    sm, ch = [], []
    for n in nomes: sm.append({'input': tempo, 'output': dado(f4(q[n]), 5126, 'VEC4')}); ch.append({'sampler': len(sm) - 1, 'target': {'node': idx[n], 'path': 'rotation'}})
    sm.append({'input': tempo, 'output': dado(f4(alt), 5126, 'VEC3')}); ch.append({'sampler': len(sm) - 1, 'target': {'node': 0, 'path': 'translation'}}); return {'name': nome, 'samplers': sm, 'channels': ch}
ani = [anima('Walk', 1.15, passo), anima('Idle', 5, quieto)]
g = {'asset': {'version': '2.0', 'generator': 'cavalo-montado.py'}, 'scene': 0, 'scenes': [{'nodes': [len(nomes) + 1]}], 'nodes': nos, 'meshes': [{'name': 'cavalo', 'primitives': [{'attributes': at, 'indices': ind, 'material': 0}]}],
     'materials': [{'name': 'cavalo', 'doubleSided': False, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .85}}], 'skins': [{'joints': list(range(len(nomes))), 'skeleton': 0, 'inverseBindMatrices': dado(f4(inv.reshape(-1, 16)), 5126, 'MAT4')}],
     'animations': ani, 'accessors': acc, 'bufferViews': views}
blob += b'\0' * (-len(blob) % 4); g['buffers'] = [{'byteLength': len(blob)}]; j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(SAIDA, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
print('GLB', os.path.getsize(SAIDA) // 1024, 'KB', len(tri) // 3, 'tri', len(co), 'v')
