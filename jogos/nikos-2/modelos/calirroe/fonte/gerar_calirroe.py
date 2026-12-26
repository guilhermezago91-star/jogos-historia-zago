"""Fonte Calírroe (prancha C08): paredão de rocha, parede de blocos com três bicas, tanque, calçada, canaleta para o Ilisso e trepadeira.
Unidade = 1 u do jogo; Z para cima; X = leste (o rio), Y = norte; origem = centro da fonte (203,2; 117,6) no chão.
  blender.exe -b --factory-startup --python fonte/gerar_calirroe.py [-- render]"""
import bpy, bmesh, sys, math
import numpy as np
from pathlib import Path
from random import Random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
AQUI = Path(__file__).resolve(); SAIDA = AQUI.parents[1]; TEX = AQUI.parent/'texturas'; RENDER = 'render' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
Q = 512; rng = np.random.default_rng(415)
def onda(e, ex=None):
    f = np.fft.fft2(rng.standard_normal((Q, Q))); k = np.fft.fftfreq(Q); ex = ex or e
    r = np.real(np.fft.ifft2(f*np.exp(-2*(math.pi**2)*((k[None]*ex)**2+(k[:, None]*e)**2)))); return r/r.std()
cor = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
base = lambda h: np.broadcast_to(cor(h), (Q, Q, 3))
mist = lambda a, b, t: a*(1-t[..., None])+b*t[..., None]
def deg(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def material(nome, img):
    p = TEX/(nome+'.jpg'); im = bpy.data.images.new(nome, Q, Q); o = np.ones((Q, Q, 4), np.float32); o[..., :3] = np.clip(img, 0, 1); im.pixels.foreach_set(o.ravel())
    im.filepath_raw = str(p); im.file_format = 'JPEG'; im.save(quality=88); bpy.data.images.remove(im)
    im = bpy.data.images.load(str(p)); im.pack(); m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .95; return m
t = mist(base('C9B796'), cor('DCCDB0'), deg(onda(44), -1, 1.4)); t = mist(t, cor('B7A17C'), .5*deg(onda(28), .8, 2)); t = mist(t, cor('9A8765'), .45*deg(onda(4), 1.7, 2.7))
PEDRA = material('Calcario claro', t*.93*(1+.035*onda(5)+.02*onda(1.5))[..., None])
t = mist(base('8D857B'), cor('A89F92'), deg(onda(46), -1, 1.4)); t = mist(t, cor('6F6962'), .6*deg(onda(26), .6, 1.9)); t = mist(t, cor('A08C70'), .4*deg(onda(36), .9, 2)); t = mist(t, cor('77804F'), .4*deg(onda(30), 1.2, 2.2))
t = mist(t, cor('55504A'), .55*(1-deg(np.abs(onda(30)+.35*onda(9)), 0, .035))*deg(onda(60), .1, 1)); ROCHA = material('Rocha cinzenta', t*(1+.045*onda(5)+.03*onda(1.5))[..., None])
JUNTA = material('Junta', base('6E604A')*(1+.05*onda(5))[..., None])
yy, xx = np.mgrid[0:Q, 0:Q]; t = np.zeros((Q, Q, 3))                                  # quatro tons de folha, do pé à ponta
for i, (a, b) in enumerate((('3F6128', '6C9440'), ('4B7030', '86AA4E'), ('375623', '5C8238'), ('6A4F33', '80623F'))): f = (xx//128) == i; t[f] = mist(base(a), cor(b), yy/Q)[f]
FOLHA = material('Folhas da trepadeira', t*(1+.05*onda(14))[..., None])

class Peca:
    def __init__(s): s.v, s.f, s.uv, s.m, s.mats = [], [], [], [], []
    def face(s, P, U, mat):
        if mat not in s.mats: s.mats.append(mat)
        o = len(s.v); s.v += [tuple(p) for p in P]; s.f.append(list(range(o, o+len(P)))); s.uv += U; s.m.append(s.mats.index(mat))
    def plano(s, P, mat, e=2.0, d=(0, 0)):
        P = [Vector(p) for p in P]; n = (P[1]-P[0]).cross(P[2]-P[0]); ax = max(range(3), key=lambda a: abs(n[a])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        s.face(P, [(p[a]/e+d[0], p[b]/e+d[1]) for p in P], mat)
    def bloco(s, x0, x1, y0, y1, z0, z1, r, ch=.022, mat=None, irr=.0):
        """Pedra aparelhada com a quina gasta: laterais, chanfro e topo."""
        d = (r.random(), r.random()); mat = mat or PEDRA; j = lambda: r.uniform(-irr, irr)
        A = [(x0+j(), y0+j()), (x1+j(), y0+j()), (x1+j(), y1+j()), (x0+j(), y1+j())]; c = [(ch, ch), (-ch, ch), (-ch, -ch), (ch, -ch)]
        an = [[(a[0]+k[0]*f, a[1]+k[1]*f, z) for a, k in zip(A, c)] for f, z in ((1, z0), (0, z0+ch), (0, z1-ch), (1, z1))]
        for P, T in zip(an, an[1:]):
            for i in range(4): k = (i+1) % 4; s.plano([P[i], P[k], T[k], T[i]], mat, 2, d)
        s.plano(an[-1], mat, 2, d); s.plano(an[0][::-1], mat, 2, d)
    def objeto(s, nome):
        m = bpy.data.meshes.new(nome); m.from_pydata(s.v, [], s.f); uv = m.uv_layers.new(name='UVMap')
        for i, q in enumerate(s.uv): uv.data[i].uv = q
        for mt in s.mats: m.materials.append(mt)
        for p, i in zip(m.polygons, s.m): p.material_index = i
        o = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(o); print('PECA', nome, sum(len(p.vertices)-2 for p in m.polygons), 'triangulos'); return o

p, r = Peca(), Random(415)
# ---- paredão: blocos de rocha de faces grandes, encaixados uns nos outros
def rocha(x, y, z, sx, sy, sz, semente):
    q = Random(semente); bm = bmesh.new()
    for i in range(24):
        h = 1-2*(i+.5)/24; a = i*2.39996+q.uniform(-.45, .45); w = math.sqrt(1-h*h); n = Vector((w*math.cos(a), w*math.sin(a), h)); k = q.uniform(.86, 1.1)
        n = Vector([math.copysign(abs(c)**.72, c) for c in n])*k; bm.verts.new((x+n.x*sx, y+n.y*sy, max(-.35, z+n.z*sz)))
    R = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.16, verts=bm.verts, edges=bm.edges); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=1, affect='EDGES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    d = (q.random(), q.random())
    for f in bm.faces:
        if f.calc_center_median().z > -.3: p.plano([v.co for v in f.verts], ROCHA, 2.6, d)
    bm.free()
for i, a in enumerate(((-3.1, -3.5, .9, 1.5, 1.45, 1.75), (-3.5, -1.5, 1.35, 1.5, 1.6, 2.35), (-3.3, .7, 1.45, 1.35, 1.6, 2.45), (-3.3, 2.7, 1.1, 1.4, 1.5, 2.1), (-2.9, 4.2, .6, 1.3, 1.1, 1.35), (-4.4, -2.7, .6, 1.2, 1.5, 1.5), (-4.5, 1.7, .7, 1.2, 1.7, 1.6),
     (-1.7, -4.25, .45, .95, .85, 1.35), (-.65, -4.5, .15, .75, .62, .72), (-1.8, 4.25, .3, .85, .75, 1.0), (-.65, 4.4, .1, .7, .6, .55), (.35, -4.75, .0, .42, .36, .32), (.15, 4.65, .0, .38, .34, .28))): rocha(*a, 40+i)
FUNDO = len(p.f)
# ---- parede de blocos entre a rocha e o tanque
def fiada(x0, x1, y0, y1, z0, z1, desl, lmin=.6, lmax=1.05, emx=False, irr=.006):
    a, b = (x0, x1) if emx else (y0, y1); u = a
    while u < b-.02:
        w = r.uniform(lmin, lmax)*(desl if u == a else 1); w = b-u if b-u-w < .3 else w; g = .007; av = r.uniform(-.012, .012)
        if emx: p.bloco(u+g, u+w-g, y0+av, y1+av, z0+g, z1-g, r, irr=irr)
        else: p.bloco(x0, x1+av, u+g, u+w-g, z0+g, z1-g, r, irr=irr)
        u += w
P0, P1 = -1.95, -1.42
p.bloco(P0+.04, P1-.03, -3.28, 3.28, -.2, 1.84, r, mat=JUNTA)
for i, (z0, z1) in enumerate(((-.2, .3), (.3, .69), (.69, 1.08), (1.08, 1.47), (1.47, 1.86))): fiada(P0, P1, -3.3, 3.3, z0, z1, 1 if i % 2 else .55)
fiada(P0-.06, P1+.10, -3.42, 3.42, 1.86, 2.02, .8, .8, 1.2)                             # cimalha
fiada(P0-.1, P1-.12, -2.35, 2.55, 2.02, 2.30, .7); fiada(P0-.14, P1-.02, -2.45, 2.65, 2.30, 2.42, .9, .8, 1.2)
# ---- bicas: bloco com cara de leão simples, boca aberta
for y in (-1.7, 0, 1.7):
    x = P1; p.bloco(x-.05, x+.10, y-.29, y+.29, .98, 1.50, r); p.bloco(x+.05, x+.36, y-.21, y+.21, 1.03, 1.44, r, .05)
    for s in (-1, 1):
        p.bloco(x+.10, x+.26, y+s*.225-.05, y+s*.225+.05, 1.34, 1.47, r, .03)               # orelhas
        p.bloco(x+.34, x+.385, y+s*.105-.045, y+s*.105+.045, 1.315, 1.35, r, .01); p.bloco(x+.345, x+.366, y+s*.105-.028, y+s*.105+.028, 1.275, 1.312, r, .004, JUNTA)
        p.bloco(x+.34, x+.43, y+s*.075-.05, y+s*.075+.05, 1.145, 1.215, r, .02)               # beiços
    p.bloco(x+.33, x+.44, y-.04, y+.04, 1.20, 1.33, r, .018); p.bloco(x+.34, x+.373, y-.085, y+.085, 1.075, 1.15, r, .006, JUNTA); p.bloco(x+.34, x+.42, y-.09, y+.09, 1.035, 1.08, r, .012)
# ---- tanque (por fora: -1,42 a 1,5 por 6,6)
E, N = 1.5, 3.3
p.plano([(P1, -3, .02), (1.2, -3, .02), (1.2, 3, .02), (P1, 3, .02)], JUNTA)
p.bloco(1.22, E-.03, -N+.03, N-.03, -.2, .5, r, mat=JUNTA)
for s in (-1, 1): p.bloco(P1, E-.03, s*3.15-.12, s*3.15+.12, -.2, .5, r, mat=JUNTA)
for i, (z0, z1) in enumerate(((-.2, .2), (.2, .53))):
    fiada(1.2, E, -N, N, z0, z1, 1 if i else .5)
    for y0 in (-N, 3.0): fiada(P1, 1.2, y0, y0+.3, z0, z1, 1 if i else .6, emx=True)
VAO = (2.45, 2.80)                                                                      # abertura do extravasor na borda leste
fiada(1.14, E+.06, -N-.06, VAO[0], .53, .65, 1, .7, 1.15); fiada(1.14, E+.06, VAO[1], N+.06, .53, .65, 1)
for y0 in (-N-.06, 2.94): fiada(P1, 1.13, y0, y0+.42, .53, .65, .8, .7, 1.1, emx=True)
for s, a in ((-1, .0), (1, .05)):                                                        # degraus nas duas pontas, como na prancha
    y = s*3.36; y0, y1 = sorted((y, y+s*.62)); fiada(-.35, 1.35, y0, y1, -.2, .30+a, .8, emx=True, irr=.02)
# canaleta de pedra que devolve a água ao Ilisso
x = E+.0; ym = sum(VAO)/2; p.bloco(E-.0, E+.34, ym-.24, ym+.24, -.2, .2, r)
while x < 4.6:
    w = r.uniform(.55, .85)
    for s in (-1, 1): p.bloco(x+.008, x+w-.008, ym+s*.20-.07, ym+s*.20+.07, -.2, .13, r, irr=.012)
    x += w
p.plano([(E, ym-.14, .055), (x, ym-.14, .02), (x, ym+.14, .02), (E, ym+.14, .055)], JUNTA)
# ---- calçada de lajes irregulares, mais solta na beira
p.plano([(E, -2.7, .045), (3.0, -2.7, .045), (3.0, 2.25, .045), (E, 2.25, .045)], JUNTA)
x = E+.01
for k, w in enumerate((.82, .78, .72)):
    y = -2.75-r.uniform(0, .3)
    while y < 2.2:
        h = r.uniform(.6, 1.05); h = 2.3-y if 2.3-y-h < .35 else h
        if k < 2 or r.random() < .72: p.bloco(x+.01, x+w-.01, y+.01, y+h-.01, -.12, .07+r.uniform(-.008, .008), r, .018, irr=.03)
        y += h
    x += w
for x, y, a, b, h in ((2.2, -4.0, .5, .3, .28), (3.1, -3.5, .36, .26, .2), (1.9, 4.2, .45, .3, .3), (1.0, 4.95, .3, .24, .18)): p.bloco(x-a, x+a, y-b, y+b, -.2, h, r, .04, irr=.05)
# ---- trepadeira: ramos que descem pela rocha e pela parede, colados na superfície
arv = BVHTree.FromPolygons([Vector(v) for v in p.v], [f for f in p.f])
def folha(c, n, tam, tom):
    n = (n+Vector((r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(-.1, .6)))).normalized(); b = Vector((0, r.uniform(-.7, .7), -1)); b = (b-n*b.dot(n)).normalized(); l = n.cross(b); u = tom*.25+r.uniform(.03, .17); c = c+n*r.uniform(.02, .09)
    a, m, z = c-b*tam*.45, c+n*tam*.16, c+b*tam*.62
    for s in (-1, 1): P = [a, m+l*s*tam*.46-b*tam*.08, z]; p.face(P if s > 0 else P[::-1], [(u, .15), (u+.02, .55), (u, .97)], FOLHA)
def ramo(y, z0, z1, larg, n, der):
    ant = None
    for i in range(n):
        t = i/(n-1); z = z0+(z1-z0)*t; yy = y+der*t+.16*math.sin(t*9+y*3); c, no, *_ = arv.ray_cast(Vector((4, yy, z)), Vector((-1, 0, 0)))
        if c is None or c.x > -.2: ant = None; continue
        if ant is not None and (c-ant).length < .6:
            l = Vector((0, .014, .004)); p.face([ant-l+no*.02, ant+l+no*.02, c+l+no*.02, c-l+no*.02], [(.8, .1), (.82, .1), (.82, .9), (.8, .9)], FOLHA)
        ant = c; k = larg*(1-.55*t)
        for _ in range(6 if t < .7 else 4):
            q, m, *_ = arv.ray_cast(Vector((4, yy+r.gauss(0, k), z+r.uniform(-.1, .1))), Vector((-1, 0, 0)))
            if q is not None and q.x < -.2 and abs(q.x-c.x) < .7 and not any(abs(q.y-b) < .42 and q.z < 1.62 for b in (-1.7, 0, 1.7)): folha(q, m, r.uniform(.15, .25), r.choice((0, 1, 1, 2)))
for a in ((-3.5, 2.5, .5, .24, 22, .15), (-3.15, 2.6, .75, .2, 20, -.1), (-2.7, 2.75, 1.25, .26, 15, .1), (-3.95, 2.2, .7, .2, 16, -.15), (-2.1, 3.4, 2.0, .24, 10, -.3), (.75, 3.7, 1.75, .22, 13, .15), (1.15, 3.6, 2.1, .2, 9, -.2), (3.15, 2.6, .7, .22, 20, -.05), (2.85, 2.7, 1.35, .24, 13, .1), (3.6, 2.1, .45, .2, 17, .2)): ramo(*a)
O = p.objeto('Calirroe')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'calirroe.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
if RENDER:
    S = bpy.context.scene; g = bpy.data.meshes.new('c'); g.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)]); S.collection.objects.link(bpy.data.objects.new('c', g))
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3; lo = bpy.data.objects.new('sol', l); lo.rotation_euler = (.6, .5, 0); S.collection.objects.link(lo)
    W = bpy.data.worlds.new('w'); W.use_nodes = True; b = next(n for n in W.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value = (.7, .8, .92, 1); b.inputs[1].default_value = .7; S.world = W
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); S.camera = c; S.view_settings.view_transform = 'Standard'
    try: S.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError: pass
    S.render.resolution_x, S.render.resolution_y = 1000, 620
    for n, q, a, f in (('geral', (9, -8.5, 5.5), (-.6, -.2, .8), 38), ('bicas', (2.6, -2.2, 2), (-1.4, .2, 1.2), 26)):
        c.location = q; c.rotation_euler = (Vector(a)-Vector(q)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = f; S.render.filepath = str(Path(sys.argv[-1])/f'calirroe-{n}.png'); bpy.ops.render.render(write_still=True)
