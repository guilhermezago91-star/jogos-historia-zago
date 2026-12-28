"""Necrópole do Cerâmico e Demósion Sema (prancha "Necrópole e Demósion Sema"): peças de teste.
Unidade = 1 u do jogo; Z para cima; frente das estelas = -Y; origem de cada peça = centro da base no chão.
Base de materiais e blocos reaproveitada de gerar_calirroe.py (D-169).
  blender.exe -b --factory-startup --python fonte/gerar_necropole.py"""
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

def pedra(a, b, m1, m2):
    t = mist(base(a), cor(b), deg(onda(44), -1, 1.4)); t = mist(t, cor(m1), .45*deg(onda(24, 9), .7, 2)); t = mist(t, cor(m2), .4*deg(onda(4), 1.6, 2.6))
    return t*(1+.03*onda(5)+.022*onda(1.5))[..., None]
PEDRA = material('Pedra dos meios-fios', pedra('C6B99F', 'DDD2BB', 'A8997C', '8B7D64'))
MARMORE = material('Marmore gasto', pedra('D9D0BE', 'EBE4D6', 'BDB095', 'A2967F'))
SULCO = material('Sulco', base('83765F')*(1+.05*onda(5))[..., None])
TERRA = material('Terra do monte', mist(mist(base('A98657'), cor('C09D6C'), deg(onda(30), -1, 1.3)), cor('7D8148'), .55*deg(onda(22), .9, 2))*(1+.05*onda(4)+.05*onda(1.3))[..., None])
yy, xx = np.mgrid[0:Q, 0:Q]; t = np.zeros((Q, Q, 3))
for i, (a, b) in enumerate((('4F6B2C', '86A34C'), ('5E7434', '9BAA57'), ('6E7038', 'B0A85E'), ('475F2A', '78964A'))): f = (xx//128) == i; t[f] = mist(base(a), cor(b), yy/Q)[f]
CAPIM = material('Capim', t)
# cerâmica: metade esquerda = lécito de fundo branco (u em volta, v altura); metade direita = barro e verniz da tigela
u = (xx % 256)/256; v = yy/Q; t = np.where((xx < 256)[..., None], base('E9DDBE'), base('A9592F')).astype(float)
esq = xx < 256; pr = cor('241C18'); oc = cor('B0713A')
def pinta(m, c): t[m] = c
pinta(esq & (v < .10), pr); pinta(esq & (v > .10) & (v < .115), oc); pinta(esq & (v > .72), pr); pinta(esq & (v > .60) & (v < .625), oc)
pinta(esq & (v > .56) & (v < .60) & (((u*24) % 1 < .5) ^ (v > .58)), pr)
for k in (.25, .75):                                                                    # figura de pé, de perfil simples, com manto
    du = u-k; h = (v-.17)/.36
    corpo = esq & (h > 0) & (h < .80) & (np.abs(du) < .072-.035*h+.004*np.sin(h*30)); pinta(corpo, cor('6A2F22') if k < .5 else cor('3B3A3E'))
    pinta(corpo & (np.abs(((du*60+h*2) % 1)-.5) < .10), cor('B98A62'))
    pinta(esq & ((du/.030)**2+((h-.90)/.095)**2 < 1), pr); pinta(esq & (np.abs(h-.60+du*2.2) < .028) & (du > 0) & (du < .13), pr)
dir_ = ~esq; pinta(dir_ & (v > .80), pr); pinta(dir_ & (v > .42) & (v < .47), pr); pinta(dir_ & (v < .08), pr)
CERAMICA = material('Ceramica pintada', t*(1+.02*onda(6))[..., None])
for m, k in ((CERAMICA, .45),): next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Roughness'].default_value = k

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


LISAS = {'Terra do monte', 'Ceramica pintada'}
def solido(p, pts, faces, mat, ch=.02, e=1.6, r=None):
    bm = bmesh.new(); V = [bm.verts.new(q) for q in pts]; [bm.faces.new([V[i] for i in f]) for f in faces]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=ch, segments=1, affect='EDGES'); d = (r.random(), r.random())
    for f in bm.faces: p.plano([q.co for q in f.verts], mat, e, d)
    bm.free()
def prisma(p, r, x, y, z, w, d, h, alto, mat, afina=0, ch=.02, eixo='x', beira=0):
    """Corpo com topo em duas águas. eixo x: empena para a frente (estela). eixo y: cumeeira no comprimento (tampa)."""
    a, b = w/2, d/2; t, q = a-afina, b-afina*.4
    P = [(x-a, y-b, z), (x+a, y-b, z), (x+a, y+b, z), (x-a, y+b, z), (x-t, y-q, z+h), (x+t, y-q, z+h), (x+t, y+q, z+h), (x-t, y+q, z+h)]
    if eixo == 'x': P += [(x, y-q, z+h+alto), (x, y+q, z+h+alto)]; F = [(0, 1, 5, 8, 4), (2, 3, 7, 9, 6), (1, 2, 6, 5), (3, 0, 4, 7), (5, 6, 9, 8), (7, 4, 8, 9), (3, 2, 1, 0)]
    else: P += [(x-t, y, z+h+alto), (x+t, y, z+h+alto)]; F = [(0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 9, 5), (3, 0, 4, 8, 7), (4, 5, 9, 8), (6, 7, 8, 9), (3, 2, 1, 0)]
    solido(p, P, F, mat, ch, r=r)
def traco(p, pts, y, g=.008, inc=0):
    """Risco gravado: fita escura rente à face da frente (que inclina para trás 'inc' por unidade de altura)."""
    Y = lambda z: y+z*inc-.0035
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        L = math.hypot(x1-x0, z1-z0) or 1; nx, nz = -(z1-z0)/L*g, (x1-x0)/L*g
        P = [Vector((x0-nx, Y(z0-nz), z0-nz)), Vector((x1-nx, Y(z1-nz), z1-nz)), Vector((x1+nx, Y(z1+nz), z1+nz)), Vector((x0+nx, Y(z0+nz), z0+nz))]
        if (P[1]-P[0]).cross(P[2]-P[0]).y > 0: P.reverse()
        p.plano(P, SULCO, .5)
def estela(p, r, x, y, w, d, h, vaso=True, pe=True, letras=False):
    z = 0
    if pe: p.bloco(x-w/2-.10, x+w/2+.10, y-d/2-.09, y+d/2+.09, -.2, .15, r, .025, PEDRA, .01); z = .14
    emp = w*.30; corpo = h-z-emp; af = .022; prisma(p, r, x, y, z, w, d, corpo, emp, MARMORE, af, .016)
    inc = af*.4/corpo; yf = y-d/2-z*inc; topo = z+corpo; m = w/2-.05
    traco(p, [(x-m, topo-.05), (x+m, topo-.05)], yf, .009, inc)
    if vaso:                                                                            # vaso gravado (loutróforo), como no detalhe da prancha
        k = w*.62; zc = topo-.10-k*1.02; perfil = [(.10, 0), (.07, .06), (.16, .22), (.23, .48), (.20, .64), (.08, .72), (.06, .88), (.13, 1)]
        for s in (-1, 1): traco(p, [(x+s*a*k, zc+b*k) for a, b in perfil], yf, .0075, inc); traco(p, [(x+s*q[0]*k, zc+q[1]*k) for q in ((.07, .92), (.19, .86), (.20, .64))], yf, .006, inc)
        for b, a in ((0, .10), (1, .13), (.52, .23)): traco(p, [(x-a*k, zc+b*k), (x+a*k, zc+b*k)], yf, .0065, inc)
    if letras:                                                                          # nomes em linhas, só sugeridos
        zz = topo-.13
        while zz > z+corpo*.42:
            u = x-m
            while u < x+m-.03:
                L = r.uniform(.05, .11); L = min(L, x+m-u); traco(p, [(u, zz), (u+L, zz)], yf, .0065, inc); u += L+.022
            zz -= .052
def monte(p, r, x0, x1, y0, y1, h, z0=.16):
    nx, ny = 16, 10; q = Random(r.random()); fase = [q.uniform(0, 6) for _ in range(4)]
    def P(i, j):
        a, b = i/nx, j/ny; s = (math.sin(math.pi*a)*math.sin(math.pi*b))**.62
        return (x0+(x1-x0)*a, y0+(y1-y0)*b, z0+h*s*(1+.10*math.sin(a*9+fase[0])*math.sin(b*7+fase[1])+.05*math.sin(a*21+fase[2]+b*13)))
    for i in range(nx):
        for j in range(ny): C = [P(i, j), P(i+1, j), P(i+1, j+1), P(i, j+1)]; p.face(C, [(c[0]/1.7, c[1]/1.7) for c in C], TERRA)
    return lambda x, y: P((x-x0)/(x1-x0)*nx, (y-y0)/(y1-y0)*ny)[2]
def capim(p, r, x, y, z, alt=.2, n=8, raio=.09, tom=None):
    for _ in range(n):
        a = r.uniform(0, 6.283); q = r.uniform(0, raio); bx, by = x+q*math.cos(a), y+q*math.sin(a); g = a+r.uniform(-.8, .8); h = alt*r.uniform(.6, 1.15); c = h*r.uniform(.2, .6)
        l = Vector((-math.sin(g), math.cos(g), 0))*alt*.055; B = Vector((bx, by, z-.02)); M = B+Vector((math.cos(g)*c*.35, math.sin(g)*c*.35, h*.6)); T = B+Vector((math.cos(g)*c, math.sin(g)*c, h)); u = (r.randrange(4) if tom is None else tom)*.25+.125
        F = [B-l, B+l, M+l*.8, T, M-l*.8]; U = [(u-.05, .03), (u+.05, .03), (u+.05, .55), (u, .97), (u-.05, .55)]; p.face(F, U, CAPIM); p.face(F[::-1], U[::-1], CAPIM)
def meio_fio(p, r, x0, x1, y0, y1, h=.30, g=.24):
    """Moldura de blocos da sepultura."""
    def linha(a, b, f):
        n = max(2, round((b-a)/.56)); c = [a]+[a+(b-a)*(i+r.uniform(-.12, .12))/n for i in range(1, n)]+[b]
        for q, s in zip(c, c[1:]): f(q+.006, s-.006, h+r.uniform(-.022, .018))
    for y in (y0, y1-g): linha(x0, x1, lambda a, b, t, y=y: p.bloco(a, b, y, y+g, -.2, t, r, .03, PEDRA, .012))
    for x in (x0, x1-g): linha(y0+g, y1-g, lambda a, b, t, x=x: p.bloco(x, x+g, a, b, -.2, t, r, .03, PEDRA, .012))
def torno(p, perfil, x, y, z, n, u0, alto=None):
    H = alto or max(q[1] for q in perfil); L = [0]
    for a, b in zip(perfil, perfil[1:]): L.append(L[-1]+math.hypot(b[0]-a[0], b[1]-a[1]))
    A = lambda i: 2*math.pi*i/n
    for k, (a, b) in enumerate(zip(perfil, perfil[1:])):
        va, vb = (a[1]/H, b[1]/H) if u0 == 0 else (L[k]/L[-1], L[k+1]/L[-1])
        for i in range(n):
            C = [(x+c[0]*math.cos(A(j)), y+c[0]*math.sin(A(j)), z+c[1]) for c, j in ((a, i), (a, i+1), (b, i+1), (b, i))]; e = lambda j: u0+.004+.492*j/n
            U = [(e(i), va), (e(i+1), va), (e(i+1), vb), (e(i), vb)]
            if a[0] < 1e-4: C, U = C[1:], U[1:]
            elif b[0] < 1e-4: C, U = C[:3], U[:3]
            p.face(C, [(q, min(.995, max(.005, w))) for q, w in U], CERAMICA)
def lecito(p, x, y, z=0, s=1):
    P = [(0, 0), (.062, 0), (.066, .02), (.045, .035), (.06, .07), (.082, .14), (.090, .30), (.088, .345), (.06, .385), (.024, .41), (.021, .49), (.05, .52), (.052, .56), (.035, .562), (0, .54)]
    torno(p, [(a*s, b*s) for a, b in P], x, y, z, 14, 0)
    ant = None
    for i in range(7):
        a = math.pi*i/6; q = Vector((x+(.026+.045*math.sin(a))*s, y, z+(.505-.075*(1-math.cos(a)))*s)); w = Vector((0, .010*s, 0))
        if ant is not None:
            for F in ([ant-w, ant+w, q+w, q-w], [q-w, q+w, ant+w, ant-w]): p.face(F, [(.02, .8)]*4, CERAMICA)
        ant = q
def tigela(p, x, y, z=0, s=1):
    torno(p, [(a*s, b*s) for a, b in ((0, 0), (.06, 0), (.055, .03), (.11, .05), (.165, .10), (.18, .15), (.168, .15), (.145, .10), (.08, .06), (0, .052))], x, y, z, 16, .5)

r = Random(415); PECAS = []
def fecha(p, nome):
    o = p.objeto(nome)
    bm = bmesh.new(); bm.from_mesh(o.data); lis = {i for i, m in enumerate(o.data.materials) if m.name in LISAS}
    vs = list({v for f in bm.faces if f.material_index in lis for v in f.verts}); bmesh.ops.remove_doubles(bm, verts=vs, dist=1e-5)
    for f in bm.faces: f.smooth = f.material_index in lis
    bm.to_mesh(o.data); bm.free(); PECAS.append(o)
def sepultura(nome, w, d, alt_e, larg_e, h, vasos, sem):
    """Moldura de pedra, monte de terra e estela na ponta direita, atrás, como no detalhe da prancha."""
    p = Peca(); q = Random(sem); meio_fio(p, q, -w/2, w/2, -d/2, d/2); z = monte(p, q, -w/2+.2, w/2-.2, -d/2+.2, d/2-.2, h)
    estela(p, q, w/2+.12+larg_e/2, .02, larg_e, .21, alt_e)
    for _ in range(15): x, y = q.uniform(-w/2+.3, w/2-.3), q.uniform(-d/2+.3, d/2-.3); capim(p, q, x, y, z(x, y), .15, 6, .07)
    for _ in range(18):
        a = q.uniform(0, 6.283); capim(p, q, (w/2+.12)*max(-1, min(1, 1.35*math.cos(a))), (d/2+.10)*max(-1, min(1, 1.35*math.sin(a))), 0, q.uniform(.14, .26), 8)
    if vasos: lecito(p, w/2+.02, -d/2-.24, s=1.05); tigela(p, w/2+.46, -d/2-.20, s=.95)
    else: tigela(p, -.1, 0, z(-.1, 0)-.015)
    fecha(p, nome)
sepultura('Sepultura_Familiar', 2.4, 1.5, 1.75, .56, .30, True, 11)
sepultura('Sepultura_Simples', 2.0, 1.3, 1.30, .42, .22, False, 23)
# túmulo de pedra com tampa em duas águas
p = Peca(); q = Random(31); W, Dp = 2.3, 1.15
p.bloco(-W/2-.12, W/2+.12, -Dp/2-.12, Dp/2+.12, -.2, .14, q, .025, PEDRA, .01)
for a, b in ((-W/2, -.38), (-.38, .42), (.42, W/2)):
    for y0, y1 in ((-Dp/2, 0), (0, Dp/2)): p.bloco(a+.004, b-.004, y0, y1, .14, .72, q, .018, PEDRA, .004)
prisma(p, q, 0, 0, .72, W+.14, Dp+.14, .10, .26, MARMORE, 0, .02, 'y')
for _ in range(16): a = q.uniform(0, 6.283); capim(p, q, (W/2+.2)*max(-1, min(1, 1.35*math.cos(a))), (Dp/2+.2)*max(-1, min(1, 1.35*math.sin(a))), 0, q.uniform(.14, .25), 8)
fecha(p, 'Tumulo_de_Pedra')
p = Peca(); q = Random(37); estela(p, q, 0, 0, .46, .21, 1.5)
for a in range(7): capim(p, q, .42*math.cos(a*.9), .3*math.sin(a*.9), 0, .2, 8)
fecha(p, 'Estela_Avulsa')
# Demósion Sema: cinco lápides lado a lado, sobre base de blocos em dois degraus
p = Peca(); q = Random(43); x = -2.1
while x < 2.09: w = min(q.uniform(.6, .85), 2.1-x); w = 2.1-x if 2.1-x-w < .3 else w; p.bloco(x+.005, x+w-.005, -.42, .42, -.2, .17, q, .025, PEDRA, .012); x += w
x = -1.95
while x < 1.94: w = min(q.uniform(.65, .95), 1.95-x); w = 1.95-x if 1.95-x-w < .3 else w; p.bloco(x+.005, x+w-.005, -.28, .30, .16, .33, q, .022, PEDRA, .006); x += w
for i, h in enumerate((1.72, 1.64, 1.68, 1.52, 1.38)):
    e = Peca(); estela(e, q, 0, 0, .60, .21, h-.32, False, False, True); o = len(p.v); X = -1.5+i*.75
    p.v += [(a+X, b+.02, c+.32) for a, b, c in e.v]
    for m in e.mats:
        if m not in p.mats: p.mats.append(m)
    p.f += [[k+o for k in f] for f in e.f]; p.uv += e.uv; p.m += [p.mats.index(e.mats[k]) for k in e.m]
for _ in range(20): capim(p, q, q.uniform(-2.2, 2.2), q.choice((-.5, .5)), 0, q.uniform(.14, .25), 8)
fecha(p, 'Demosion_Fileira')
p = Peca(); q = Random(53); x = -3
while x < 2.98: w = min(q.uniform(.42, .72), 3-x); p.bloco(x+.02, x+w-.02, -.17, .17, -.2, q.uniform(.24, .33), q, .035, PEDRA, .03); x += w
for _ in range(9): capim(p, q, q.uniform(-2.9, 2.9), q.choice((-.23, .23)), 0, .2, 8)
fecha(p, 'Borda_da_Estrada')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'necropole.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
bpy.ops.wm.save_as_mainfile(filepath=str(SAIDA/'fonte'/'necropole.blend'))
