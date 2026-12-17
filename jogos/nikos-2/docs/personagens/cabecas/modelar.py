# Modela as cabeças de teste (Fase 1) no Blender. Só grava nesta pasta.
# Rodar: blender -b --factory-startup -P modelar.py
# Eixos do desenho: x = lado, y = altura, z = frente (como no jogo). Origem: meio da cabeça, na altura dos olhos. Metros.
import bpy, os, math
import numpy as np
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
V = lambda *a: np.array(a, float)

# ---------- formas (distância com sinal) ----------
def elip(p, c, r):
    q = p - V(*c); r = V(*r)
    k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9
    return k0 * (k0 - 1) / k1
def caps(p, a, b, ra, rb):
    a, b = V(*a), V(*b); ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def une(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def tira(a, b, k):
    h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a + (-b - a) * h + k * h * (1 - h)

PESSOAS = {
    'nikos': dict(pele=(0xc0, 0x8a, 0x62), cabelo=(0x3a, 0x2a, 0x1c), iris=(0x5a, 0x3a, 0x20), olho=.0160, ox=.0315, oy=.000, oz=.0665, Hu=29, Hl=18,
                  queixo=1.15, nariz=1.0, boch=1.0, rosto=1.0, sobr=1.0, franja=.050, cachos=.0135, boca=1.0),
    'crianca': dict(pele=(0xc7, 0x9a, 0x74), cabelo=(0x2e, 0x20, 0x18), iris=(0x4a, 0x30, 0x1c), olho=.0180, ox=.0325, oy=-.008, oz=.0620, Hu=34, Hl=22,
                  queixo=.72, nariz=.70, boch=1.30, rosto=.90, sobr=.6, franja=.036, cachos=.0140, boca=.85),
}

def campo_cabeca(p, o):
    R, Q, B, N = o['rosto'], o['queixo'], o['boch'], o['nariz']; ey = o['oy']
    s = p.copy(); s[..., 0] = np.abs(s[..., 0])          # rosto simétrico
    d = elip(s, (0, .030, -.016), (.0765, .090, .095))
    d = une(d, elip(s, (0, -.034 * R, .022), (.0570, .076 * R, .067)), .030)
    d = une(d, elip(s, (.033, -.056 * R, .012), (.022, .028, .034)), .030)                       # canto do maxilar
    d = une(d, elip(s, (0, -.091 * R, .060), (.021 * Q + .003, .017, .022 * Q + .003)), .022)     # queixo
    d = une(d, elip(s, (.034, -.034 * R, .056), (.021 * B, .019 * B, .020)), .022)               # maçã do rosto
    d = une(d, caps(s, (0, ey + .024, .078), (.044, ey + .021, .058), .009 * (.5 + .5 * Q), .007), .014)   # testa/sobrancelha
    d = tira(d, elip(s, (o['ox'], ey + .001, o['oz'] + .030), (.0215, .0150, .020)), .012)        # cavidade dos olhos
    d = une(d, caps(s, (0, ey + .016, .079), (0, -.029 * R, .094 + .009 * N), .0062 * N, .0092 * N), .010)  # dorso do nariz
    d = une(d, elip(s, (0, -.030 * R, .097 + .008 * N), (.0098 * N, .0088 * N, .0092 * N)), .005)  # ponta
    d = une(d, elip(s, (.0098 * N, -.032 * R, .091 + .004 * N), (.0062 * N, .0062 * N, .0085 * N)), .005)  # asas
    d = tira(d, elip(s, (.0050 * N, -.0385 * R, .094 + .004 * N), (.0026, .0026, .0040)), .003)   # narinas
    w = o['boca']; by = -.058 * R
    d = une(d, elip(s, (0, by, .068), (.027 * w, .016, .019)), .016)                              # volume da boca
    b = s.copy(); b[..., 1] -= 9.0 * s[..., 0] ** 2
    d = une(d, elip(b, (.0050, by + .0042, .0845), (.0185 * w, .0040, .0060)), .006)             # lábio de cima
    d = une(d, elip(b, (0, by - .0055, .0840), (.0165 * w, .0052, .0066)), .006)                 # lábio de baixo
    d = tira(d, elip(b, (0, by - .0004, .0935), (.0235 * w, .0015, .0065)), .0030)            # linha da boca
    d = tira(d, elip(s, (0, by - .0160, .0905), (.016, .0042, .0070)), .010)                      # dobra acima do queixo
    d = une(d, caps(s, (0, -.060, -.022), (0, -.180, -.034), .042, .0445), .018)                    # pescoço
    return d

def raios(n):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n, radius=1); ob = bpy.context.object; me = ob.data
    c = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', c)
    f = np.array([q.vertices[:] for q in me.polygons]); bpy.data.objects.remove(ob)
    return c.reshape(-1, 3), f
def projetar(dirs, campo, centro, alcance=.19, perto=.02):
    ts = np.linspace(alcance, perto, 170); t = np.full(len(dirs), perto); achou = np.zeros(len(dirs), bool)
    for a in ts:
        d = campo(centro + dirs * a); novo = (~achou) & (d < 0); t[novo] = a; achou |= novo
    lo, hi = t.copy(), np.minimum(t + (ts[0] - ts[1]), alcance)
    for _ in range(12):
        m = (lo + hi) / 2; den = campo(centro + dirs * m[:, None]) < 0; lo = np.where(den, m, lo); hi = np.where(den, hi, m)
    return centro + dirs * lo[:, None]

def suave(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def mancha(p, c, r): return np.exp(-np.sum(((p - V(*c)) / V(*r)) ** 2, axis=-1))

# ---------- objetos ----------
def objeto(nome, verts, faces, cor, mat, dec=None, liso=True):
    me = bpy.data.meshes.new(nome)
    b = np.stack([verts[:, 0], -verts[:, 2], verts[:, 1]], 1)     # x, altura, frente -> eixos do Blender (frente = -Y)
    me.from_pydata(b.tolist(), [], [list(map(int, f)) for f in faces]); me.update()
    ca = me.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT')
    ca.data.foreach_set('color', np.concatenate([np.clip(cor, 0, 1), np.ones((len(cor), 1))], 1).ravel())
    me.color_attributes.render_color_index = 0; me.color_attributes.active_color_index = 0
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat)
    if dec:
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, dec / len(faces));  bpy.ops.object.modifier_apply(modifier='d')
    for q in o.data.polygons: q.use_smooth = liso
    return o
def material(nome, rug):
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree
    bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = rug
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Cor'; nt.links.new(a.outputs['Color'], bs.inputs['Base Color'])
    return m

def grade(U, W): return [(i * W + j, i * W + j + 1, (i + 1) * W + j + 1, (i + 1) * W + j) for i in range(U - 1) for j in range(W - 1)]
def ponto_esf(c, r, az, el): return V(c[0] + r * math.sin(az) * math.cos(el), c[1] + r * math.sin(el), c[2] + r * math.cos(az) * math.cos(el))

def fazer(nome, o):
    rgb = lambda c: V(*c) / 255
    pele, cab = rgb(o['pele']), rgb(o['cabelo']); centro = V(0, -.012, .0)
    mP, mC, mO = material('Pele', .62), material('Cabelo', .85), material('Olho', .25)
    dirs, tri = raios(6)
    dirs = np.stack([dirs[:, 0], dirs[:, 2], -dirs[:, 1]], 1); dn = dirs + V(0, -.12, .50); dn /= np.linalg.norm(dn, axis=1)[:, None]
    campo = lambda p: campo_cabeca(p, o)
    p = projetar(dn, campo, centro)
    R, ey = o['rosto'], o['oy']; s = p.copy(); s[:, 0] = np.abs(s[:, 0]); by = -.058 * R
    # tom da pele: rubor nas bochechas, nariz; lábios; sombra nos olhos
    cor = np.tile(pele, (len(p), 1))
    def tinge(w, alvo): nonlocal cor; w = np.clip(w, 0, 1)[:, None]; cor = cor * (1 - w) + V(*alvo) * w
    verm = pele * V(1.02, .70, .62)
    tinge(.45 * mancha(s, (.042, -.030 * R, .065), (.020, .016, .04)), verm); tinge(.35 * mancha(s, (0, -.030 * R, .103), (.012, .012, .02)), verm)
    tinge(.40 * mancha(s, (o['ox'], ey + .004, o['oz'] + .014), (.024, .015, .02)), pele * V(.86, .76, .71))
    frente = suave(.070, .080, p[:, 2]); larg = .0225 * o['boca']
    xx = np.clip(1 - (s[:, 0] / larg) ** 2, 0, 1); dy = p[:, 1] - by - 9.0 * s[:, 0] ** 2
    labio = suave(0, .25, xx) * suave(-.0115, -.0085, dy - (1 - xx) * .006) * (1 - suave(.0058, .0082, dy + (1 - xx) * .004)) * frente
    tinge(.80 * labio, pele * V(.92, .68, .62)); tinge(.75 * np.exp(-(dy / .0016) ** 2) * suave(0, .1, xx) * frente, pele * V(.50, .32, .28))
    cabeca = objeto('cabeca', p, tri, cor, mP, dec=3000)

    # cabelo: calota de cachos, com a beira mergulhando na pele
    rng = np.random.default_rng(4 if nome == 'nikos' else 9); n = 230; i = np.arange(n) + .5
    fi = np.arccos(1 - 2 * i / n); te = np.pi * (1 + 5 ** .5) * i
    cd = np.stack([np.cos(te) * np.sin(fi), np.cos(fi), np.sin(te) * np.sin(fi)], 1) + rng.normal(0, .035, (n, 3)); cd /= np.linalg.norm(cd, axis=1)[:, None]
    def linha(az):   # altura da linha do cabelo: 0 = frente, 1 = nuca
        t = np.abs(az) / np.pi; f = o['franja']
        return f + (.012 - f) * suave(.20, .42, t) + (-.050 - .012) * suave(.50, .72, t)
    cp = projetar(cd, lambda q: elip(q, (0, .030, -.016), (.0765, .090, .095)), centro)
    ok = cp[:, 1] > linha(np.arctan2(cp[:, 0], cp[:, 2])) + .004; cp, cn = cp[ok], cd[ok]
    raio = o['cachos'] * rng.uniform(.85, 1.2, len(cp))
    def campo_cab(q):
        d = elip(q, (0, .030, -.016), (.0805, .094, .099))
        for c, nn, r in zip(cp, cn, raio):
            d = une(d, np.linalg.norm(q - (c + nn * .004), axis=-1) - r, .0035)
        return d
    h = projetar(dirs, campo_cab, centro); pd = projetar(dirs, campo, centro)
    borda = suave(-.010, .006, h[:, 1] - linha(np.arctan2(h[:, 0], h[:, 2])))
    h = h * borda[:, None] + (centro + (pd - centro) * .93) * (1 - borda[:, None])
    fica = borda > .02; ft = tri[fica[tri].any(1)]
    prof = np.linalg.norm((h - V(0, .030, -.016)) / V(.0765, .090, .095), axis=1)
    cc = cab * (.62 + .75 * suave(1.04, 1.24, prof))[:, None]
    cabelo = objeto('cabelo', h, ft, cc, mC, dec=1800)

    # olhos, pálpebras, cílios
    partes = [cabeca]; r = o['olho']; azm = math.radians(62)
    for l in (-1, 1):
        c = (l * o['ox'], ey, o['oz'])
        U, W = 15, 15; vs, cs = [], []
        for a in range(U):           # globo: polo voltado para a frente, um pouco para dentro
            th = math.pi * .62 * a / (U - 1)
            for b in range(W):
                ph = 2 * math.pi * b / (W - 1); d = V(math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th))
                y = -.03 * l; d = V(d[0] * math.cos(y) + d[2] * math.sin(y), d[1], -d[0] * math.sin(y) + d[2] * math.cos(y))
                vs.append(V(*c) + d * r); g = math.degrees(th)
                cs.append(V(.04, .03, .025) if g < 12 else rgb(o['iris']) * (1.15 if g < 22 else .75) if g < 29 else V(.93, .90, .85) if g < 60 else V(.8, .7, .64))
        partes.append(objeto('olho', np.array(vs), grade(U, W), np.array(cs), mO))
        # brilho do olho
        bl = ponto_esf(c, r * 1.005, math.radians(-10), math.radians(13)); vs = [bl + V(math.cos(k) * .0017, math.sin(k) * .0017, .0006) for k in np.linspace(0, 2 * math.pi, 9)[:-1]]
        partes.append(objeto('brilho', np.array(vs), [tuple(range(8))], np.ones((8, 3)), mO))
        for lado, H in ((1, o['Hu']), (-1, o['Hl'])):
            U, W = 15, 5; vs, cs, ci = [], [], []
            for a in range(U):
                az = math.radians(-95 + 190 * a / (U - 1)); k = max(0, 1 - (az / azm) ** 2) ** .75
                inc = math.radians(4) * (az * l) / azm        # canto de fora um pouco mais alto
                e0 = lado * math.radians(H) * k + inc
                for b in range(W):
                    t = b / (W - 1); el = e0 + (lado * math.radians(88) - e0) * t
                    vs.append(ponto_esf(c, r * (1.01 if b == 0 else 1.085 - .16 * (t - .25) ** 2 * (1 if lado == 1 else 2.2)), az, el)); cs.append(pele * ((V(.86, .76, .71) if lado == 1 else V(.93, .85, .81)) if b == 0 else V(.97, .93, .91)))
                if lado == 1 and abs(az) <= azm * 1.08:
                    gro = .10 + .10 * k
                    for rr, ee in ((1.04, e0 - .02), (1.13, e0 + .01), (1.10, e0 + gro)): ci.append(ponto_esf(c, r * rr, az, ee))
            fs = grade(U, W); partes.append(objeto('palpebra', np.array(vs), fs if lado == 1 else [f[::-1] for f in fs], np.array(cs), mP))
            if ci: partes.append(objeto('cilio', np.array(ci), grade(len(ci) // 3, 3), np.tile(cab * .45, (len(ci), 1)), mC))
        # sobrancelha: fita grossa sobre a pele
        U, W = 13, 6; vs = []
        pts = [(.0115 + .0395 * t, ey + .0235 + .0075 * math.sin(math.pi * min(1, t * .80 + .12)) - .0035 * t) for t in np.linspace(0, 1, U)]
        for k, (x, y) in enumerate(pts):
            t = k / (U - 1); esp = (.0044 * (1 - .72 * t) * (.55 + .45 * min(1, t * 6))) * (.62 + .38 * o['sobr'])
            z = np.linspace(.12, .02, 500); q = np.stack([np.full(500, x), np.full(500, y), z], 1); zz = z[np.argmax(campo(q) < 0)]
            for b in range(W):
                f = 2 * math.pi * b / (W - 1); vs.append(V(l * x, y + esp * math.sin(f), zz + .0022 * math.cos(f)))
        fs = grade(U, W); partes.append(objeto('sobrancelha', np.array(vs), fs if l == -1 else [f[::-1] for f in fs], np.tile(cab * .85, (len(vs), 1)), mC))
        # orelha: raio-projeção própria
        eo = V(l * .0745, -.012, -.010)
        def campo_or(q):
            a = q - eo; a[..., 0] *= l; a2 = a.copy(); a2[..., 0] -= a[..., 2] * -.42
            d = elip(a2, (0, 0, 0), (.0075, .0285, .0165)); d = une(d, elip(a2, (0, -.019, .003), (.0055, .0095, .0080)), .006)
            return tira(d, elip(a2, (.0085, .003, .002), (.0070, .0190, .0100)), .003)
        d2, t2 = raios(4); e = projetar(d2, campo_or, eo + V(-l * .0035, 0, 0), .05, .0008)
        fundo = mancha((e - eo) * V(l, 1, 1), (.004, .003, .002), (.006, .014, .008))[:, None]
        partes.append(objeto('orelha', e, t2, pele * V(1.0, .95, .93) * (1 - .40 * fundo), mP, dec=420))
    # normais para fora e junção por material
    for x in partes + [cabelo]:
        bpy.ops.object.select_all(action='DESELECT'); x.select_set(True); bpy.context.view_layer.objects.active = x
        if x.name.split('.')[0] in ('cabeca', 'cabelo', 'orelha', 'sobrancelha'):
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    for x in partes:    # casca aberta: confere pela frente
        if x.name.split('.')[0] in ('olho', 'palpebra', 'cilio', 'brilho'):
            cen = Vector((0, 0, 0)); ce = sum((v.co for v in x.data.vertices), Vector()) / len(x.data.vertices); lx = 1 if ce.x > 0 else -1
            cen = Vector((lx * o['ox'], -o['oz'], ey)); soma = sum((q.center - cen).dot(q.normal) * q.area for q in x.data.polygons)
            if soma < 0: x.data.flip_normals()
    bpy.ops.object.select_all(action='DESELECT')
    for x in partes + [cabelo]: x.select_set(True)
    bpy.context.view_layer.objects.active = cabeca; bpy.ops.object.join(); cabeca.name = cabeca.data.name = 'cabeca_' + nome
    return cabeca

def camera(nome, az, tam=.30, alvo=(0, 0, .004)):
    sc = bpy.context.scene
    for x in [x for x in bpy.data.objects if x.name.startswith('_')]: bpy.data.objects.remove(x)
    c = bpy.data.cameras.new('_c'); c.lens = 85; ob = bpy.data.objects.new('_cam', c); sc.collection.objects.link(ob); sc.camera = ob
    d = Vector((math.sin(az), -math.cos(az), .04)).normalized(); ob.location = Vector(alvo) + d * tam * 85 / 36 * 1.05; ob.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    for k, (e, rot) in enumerate(((2.6, (48, 0, 32)), (.8, (65, 0, -60)))):
        l = bpy.data.lights.new('_l%d' % k, 'SUN'); l.energy = e; l.angle = .15; lo = bpy.data.objects.new('_sol%d' % k, l); sc.collection.objects.link(lo); lo.rotation_euler = [math.radians(x) for x in rot]
    if not sc.world:
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value = (.80, .84, .80, 1); b.inputs[1].default_value = .55
    sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.render.resolution_x = sc.render.resolution_y = 520
    sc.render.filepath = os.path.join(AQUI, nome + '.png'); bpy.ops.render.render(write_still=True)

for nome, o in PESSOAS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ob = fazer(nome, o); print('CABECA', nome, sum(len(q.vertices) - 2 for q in ob.data.polygons), 'triangulos', len(ob.data.materials), 'materiais')
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(AQUI, nome + '.glb'), export_format='GLB', use_selection=True, export_animations=False, export_vertex_color='MATERIAL')
    # as cores foram pensadas para o jogo (sem correção de gama); para a foto do Blender, converte
    ca = ob.data.color_attributes['Cor']; a = np.zeros(len(ca.data) * 4); ca.data.foreach_get('color', a); a = a.reshape(-1, 4); a[:, :3] **= 2.2; ca.data.foreach_set('color', a.ravel())
    for v, az in (('frente', 0), ('tres', .65), ('lado', 1.5)): camera('render-%s-%s' % (nome, v), az)
print('FIM')
