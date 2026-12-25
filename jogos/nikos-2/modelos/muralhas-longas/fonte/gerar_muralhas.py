"""Muralhas Longas (prancha D01): módulo de muro de 6 u, torre com telhado, portão de madeira e obra de conserto.
Medidas da prancha: 3 u de pedra + 2 u de adobe com merlões; torre com cerca de 4 u de lado; vão do portão 7 u.
O muro corre ao longo de X, base em 0, pivô no centro. Para fora da cidade: -Y (o lado das seteiras).
  blender.exe -b --factory-startup --python fonte/gerar_muralhas.py [-- render]"""
import bpy, sys, math
import numpy as np
from pathlib import Path
from random import Random
from mathutils import Vector
AQUI = Path(__file__).resolve(); SAIDA = AQUI.parents[1]; TEX = AQUI.parent/'texturas'; RENDER = 'render' in sys.argv
L, PED, TOT, B0, B1, AD = 6.0, 3.0, 5.0, 1.6, 1.25, 1.12     # comprimento, pedra, total, meia base, meio topo da pedra, meio adobe
bpy.ops.wm.read_factory_settings(use_empty=True)

# ------------------------------------------------ texturas
Q = 512; rng = np.random.default_rng(415)
def onda(e, ex=None):
    """Ruído suave que se repete nas bordas; e = tamanho da mancha em pixels."""
    f = np.fft.fft2(rng.standard_normal((Q, Q))); k = np.fft.fftfreq(Q); ex = ex or e
    r = np.real(np.fft.ifft2(f*np.exp(-2*(math.pi**2)*((k[None]*ex)**2+(k[:, None]*e)**2)))); return r/r.std()
cor = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
mist = lambda a, b, t: a*(1-t[..., None])+b*t[..., None]
def deg(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def material(nome, img=None, rug=.95):
    p = TEX/(nome+'.jpg')
    if img is not None:
        im = bpy.data.images.new(nome, Q, Q); o = np.ones((Q, Q, 4), np.float32); o[..., :3] = np.clip(img, 0, 1); im.pixels.foreach_set(o.ravel())
        im.filepath_raw = str(p); im.file_format = 'JPEG'; im.save(quality=88); bpy.data.images.remove(im)
    im = bpy.data.images.load(str(p)); im.pack(); m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug; return m
yy, xx = np.mgrid[0:Q, 0:Q]
t = mist(np.broadcast_to(cor('978E80'), (Q, Q, 3)), cor('B9AE9B'), deg(onda(46), -1, 1.4)); t = mist(t, cor('7B756D'), .7*deg(onda(30), .7, 1.9)); t = mist(t, cor('A99878'), .5*deg(onda(38), .8, 1.9))
t = mist(t, cor('C6BFB1'), .5*deg(onda(7), 1.4, 2.4)); t = mist(t, cor('625C55'), .6*deg(onda(4), 1.7, 2.6)); t = t*(1+.05*onda(5)+.03*onda(1.5))[..., None]
t[:36] = cor('564D42')*(1+.08*onda(4)[:36])[..., None]                                                      # faixa de baixo: junta seca, escura
PEDRA = material('Pedra da muralha', t*1.13)
t = mist(np.broadcast_to(cor('C3935A'), (Q, Q, 3)), cor('D8B27A'), deg(onda(60), -1, 1.3)); t = mist(t, cor('AD7B45'), .6*deg(onda(50), .6, 1.9)); t = mist(t, cor('E2C392'), .4*deg(onda(24), 1.1, 2.1))
t = mist(t, cor('9A6A3B'), .45*deg(onda(46, 7), 1.0, 2.2))                                                  # escorridos da chuva
fi = yy//32; ju = (yy % 32 < 3) | ((xx+(fi % 2)*32) % 64 < 3); nu = deg(onda(44), .8, 1.5)                 # onde o reboco de barro caiu aparecem os tijolos
tom = rng.random((16, 9))[fi, ((xx+(fi % 2)*32) % 512)//64]
t = mist(t, t*(.86+.22*tom)[..., None], nu); t = mist(t, cor('8A5E36'), .75*nu*ju); t = t*(1+.03*onda(5)+.03*onda(1.4))[..., None]
r = np.abs(onda(40)+.3*onda(10)); t = mist(t, cor('8C6038'), .5*(1-deg(r, 0, .03))*deg(onda(70), .2, 1))
ADOBE = material('Adobe da muralha', t); TELHA = material('Telha terracota'); MAD = material('Madeira castanha')

# ------------------------------------------------ malha
class Peca:
    def __init__(s, nome): s.nome, s.v, s.f, s.uv, s.m, s.mats = nome, [], [], [], [], []
    def face(s, P, U, mat):
        if mat not in s.mats: s.mats.append(mat)
        o = len(s.v); s.v += [tuple(p) for p in P]; s.f.append(list(range(o, o+len(P)))); s.uv += U; s.m.append(s.mats.index(mat))
    def plano(s, P, mat, e=3.0, d=(0, 0)):
        """Face com a textura projetada no eixo mais próximo; e = tamanho, em u, de uma repetição."""
        P = [Vector(p) for p in P]; n = (P[1]-P[0]).cross(P[2]-P[0]); ax = max(range(3), key=lambda a: abs(n[a])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        s.face(P, [(p[a]/e+d[0], p[b]/e+d[1]) for p in P], mat)
    def caixa(s, x0, x1, y0, y1, z0, z1, mat, e=3.0, d=(0, 0), topo=0, sem=''):
        """topo = quanto a face de cima encolhe; sem = faces que não se veem (b baixo, c cima)."""
        a = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]; c = [(x0+topo, y0+topo, z1), (x1-topo, y0+topo, z1), (x1-topo, y1-topo, z1), (x0+topo, y1-topo, z1)]
        for i in range(4): j = (i+1) % 4; s.plano([a[i], a[j], c[j], c[i]], mat, e, d)
        if 'c' not in sem: s.plano(c, mat, e, d)
        if 'b' not in sem: s.plano(a[::-1], mat, e, d)
    def viga(s, x0, x1, y0, y1, z0, z1, r, escura=False):
        """Madeira com o veio no comprimento."""
        d = (x1-x0, y1-y0, z1-z0); lon = max(range(3), key=lambda k: d[k]); c = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]; q = (.52 if escura else .02)
        for f in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)):
            P = [c[i] for i in f]; ou = [k for k in range(3) if k != lon and max(p[k] for p in P)-min(p[k] for p in P) > 1e-6]; o = ou[0] if ou else (lon+1) % 3
            m = min(p[o] for p in P); a, b = r.random()*.2, r.random(); s.face(P, [(q+a+min(.24, (p[o]-m)*.5), p[lon]/1.8+b) for p in P], MAD)
    def pedras(s, a, b, n, fiadas, r, fase=None, h0=B0, h1=B1, alt=PED, base=-.5):
        """Face de pedra em talude entre a e b (2D), virada para n: blocos irregulares de junta seca. fase: as juntas continuam no módulo vizinho."""
        a, b, n = Vector(a), Vector(b), Vector(n); C = (b-a).length; u = (b-a)/C; Z = [0]+[alt*(k+1)/fiadas+((.05, -.04, .03, -.05, 0)[k] if k < fiadas-1 else 0) for k in range(fiadas)]
        rec = lambda z: h0+(h1-h0)*min(max(z, 0), alt)/alt
        def P(x, z, fora): q = u*x+n*(rec(z)+fora); return (a.x+q.x, a.y+q.y, z)
        for k in range(fiadas):
            z0, z1 = (base if k == 0 else Z[k]), Z[k+1]
            if fase is not None: ju = [fase[k]]; fim = fase[k]+C
            else: ju = [0]; fim = C
            while fim-ju[-1] > 1.75: ju.append(ju[-1]+r.uniform(.62, 1.28))
            if fim-ju[-1] > 1.3: ju.append((ju[-1]+fim)/2)
            ju.append(fim); inc = [r.uniform(-.05, .05) for _ in ju]; inc[0] = inc[-1] = 0
            for i in range(len(ju)-1):
                xa, xb, g, f = ju[i], ju[i+1], .021, r.uniform(.0, .026); du, dv = r.random(), r.uniform(.10, .55)
                E = [(xa-inc[i], z0), (xb-inc[i+1], z0), (xb+inc[i+1], z1), (xa+inc[i], z1)]; I = [(E[0][0]+g, z0+g), (E[1][0]-g, z0+g), (E[2][0]-g, z1-g), (E[3][0]+g, z1-g)]
                pe = [P(x, z, -.055) for x, z in E]; pi = [P(x+r.uniform(-.012, .012), z, f+r.uniform(-.010, .010)) for x, z in I]
                s.face(pi, [(du+(x-xa)/3.4, dv+(z-z0)/3.4) for x, z in I], PEDRA)
                for j in range(4): q = (j+1) % 4; s.face([pe[j], pe[q], pi[q], pi[j]], [(du, .02), (du+.2, .02), (du+.2, .066), (du, .066)], PEDRA)
    def furada(s, x0, x1, y, z0, z1, furos, dentro, mat=None, dx=0, eixo=0, fundo=.4):
        """Parede de adobe com aberturas (x0, x1, z0, z1), viradas para fora no sinal 'dentro'. eixo 1 = parede ao longo de Y."""
        mat = mat or ADOBE; XX = sorted({x0, x1, *[q for f in furos for q in f[:2]]}); ZZ = sorted({z0, z1, *[q for f in furos for q in f[2:]]})
        def T(P): P = P if dentro > 0 else P[::-1]; return [(p[1], p[0], p[2]) for p in P][::-1] if eixo else P
        for i in range(len(XX)-1):
            for j in range(len(ZZ)-1):
                a, b, c, d = XX[i], XX[i+1], ZZ[j], ZZ[j+1]
                if any(f[0] <= a and b <= f[1] and f[2] <= c and d <= f[3] for f in furos): continue
                s.plano(T([(a, y, c), (b, y, c), (b, y, d), (a, y, d)]), mat, d=(dx, 0))
        for a, b, c, d in furos:
            w = y+dentro*fundo; k = [(a, c), (b, c), (b, d), (a, d)]
            for i in range(4): p, q = k[i], k[(i+1) % 4]; s.face(T([(q[0], y, q[1]), (p[0], y, p[1]), (p[0], w, p[1]), (q[0], w, q[1])])[::-1], [(.1, .06), (.2, .06), (.2, .01), (.1, .01)], PEDRA)
            s.face(T([(a, w, c), (b, w, c), (b, w, d), (a, w, d)]), [(.3, .01), (.31, .01), (.31, .02), (.3, .02)], PEDRA)
    def objeto(s, col):
        me = bpy.data.meshes.new(s.nome); me.from_pydata(s.v, [], s.f); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set('material_index', s.m)
        me.uv_layers.new().data.foreach_set('uv', [q for u in s.uv for q in u]); me.update(); o = bpy.data.objects.new(s.nome, me); col.objects.link(o)
        print('INFO', s.nome, sum(len(f)-2 for f in s.f), 'triângulos', len(s.mats), 'materiais'); return o

FASE = [.0, .47, .2, .66, .31]; col = bpy.context.scene.collection
def muro(nome, seed):
    r, p, h = Random(seed), Peca(nome), L/2
    p.pedras((-h, 0), (h, 0), (0, -1), 5, r, FASE); p.pedras((h, 0), (-h, 0), (0, 1), 5, r, FASE[::-1])
    for s in (-1, 1): p.plano([(-h, s*B1, PED), (h, s*B1, PED), (h, s*(AD-.02), PED+.03), (-h, s*(AD-.02), PED+.03)][::-s], PEDRA, 3.4, (.1, .3))
    mer = [(-h+.4+2*i, -h+1.6+2*i) for i in range(3)]; zm = TOT-.52; d = (seed*.37 % 1)
    fr = lambda q: [((a+b)/2-.075, (a+b)/2+.075, 3.72, 4.18) for i, (a, b) in enumerate(mer) if i in q]
    p.furada(-h, h, -AD, PED, zm, fr((0, 1, 2)), 1, dx=d); p.furada(-h, h, AD, PED, zm, fr((seed % 3,)), -1, dx=d+.4)
    p.plano([(-h, -AD, zm), (h, -AD, zm), (h, AD, zm), (-h, AD, zm)], ADOBE, d=(d, 0))
    for a, b in mer:
        for s in (-1, 1): j = r.uniform(-.03, .03); y0, y1 = sorted((s*AD, s*(AD-.42))); p.caixa(a+j, b+j, y0, y1, zm, TOT+r.uniform(-.04, .03), ADOBE, d=(d, 0), topo=.035, sem='b')
    return p.objeto(col)

def telhado(p, m, z0, sobe, r):
    """Quatro águas: fileiras de telhas do beiral até a quina de cada lado."""
    n = 11; w = 2*m/n
    for lado in range(4):
        c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][lado]; R = lambda x, y, z: (x*c-y*s, x*s+y*c, z)
        p.face([R(-m, -m, z0-.05), R(m, -m, z0-.05), R(0, 0, z0+sobe-.05)], [(.92, .1), (.98, .1), (.95, .9)], TELHA)
        for i in range(n):
            x = -m+w*(i+.5); fim = m-abs(x)+w*.25; seg = max(1, round(fim/.55)); tom = r.randrange(7)
            for k in range(seg):
                a, b = fim*k/seg, fim*(k+1)/seg+.05; za, zb = z0+sobe*a/m, z0+sobe*b/m; q = (tom if r.random() < .6 else r.randrange(7))/8; e = .05*(1 if k else 1.3)
                pr = [(-w*.40, 0), (-w*.22, .10), (w*.22, .10), (w*.40, 0)]; A = [R(x+u, -m+a, za+v+e) for u, v in pr]; C = [R(x+u*.86, -m+b, zb+v*.8) for u, v in pr]
                for j in range(3): p.face([A[j], A[j+1], C[j+1], C[j]], [(q+.01+.035*j, .04), (q+.045+.035*j, .04), (q+.045+.035*j, .95), (q+.01+.035*j, .95)], TELHA)
                p.face([A[0], A[3], A[2], A[1]], [(.9, .8)]*4, TELHA)
        P0, P1 = Vector(R(-m, -m, z0+.10)), Vector(R(0, 0, z0+sobe+.12)); t = (P1-P0).normalized(); l = t.cross(Vector((0, 0, 1))).normalized()*.13; al = Vector((0, 0, .11))
        for a, b in ((P0-l, P0+al), (P0+al, P0+l)): p.face([a+(P1-P0), a, b, b+(P1-P0)], [(.27, .9), (.27, .1), (.35, .1), (.35, .9)], TELHA); 
    p.caixa(-.16, .16, -.16, .16, z0+sobe-.05, z0+sobe+.26, TELHA, 4, (.1, .2), .06)
    p.face([(-m, m, z0-.06), (m, m, z0-.06), (m, -m, z0-.06), (-m, -m, z0-.06)], [(.6, .1), (.9, .1), (.9, .9), (.6, .9)], MAD)

def torre():
    r, p = Random(7), Peca('Torre'); b0, b1, a, zt = 2.4, 2.08, 1.96, 6.3
    K = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for i, n in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))):                    # quatro faces em talude: as quinas se fecham com blocos inclinados
        u = Vector((-n[1], n[0])); C0 = b0
        ini = len(p.v); p.pedras(-u*C0, u*C0, n, 5, r, None, b0, b1)
        for q in range(ini, len(p.v)):                                            # cada fiada encolhe junto com o talude
            v = Vector(p.v[q]); t = v.x*u.x+v.y*u.y; k = (b0+(b1-b0)*min(max(v.z, 0), PED)/PED)/b0; w = t*k-t; p.v[q] = (v.x+u.x*w, v.y+u.y*w, v.z)
    p.plano([(x*b1, y*b1, PED) for x, y in K], PEDRA, 3.4)
    J = [(-1.12, -.72, 5.1, 5.8), (-.2, .2, 5.1, 5.8), (.72, 1.12, 5.1, 5.8), (-.09, .09, 3.8, 4.4)]
    p.furada(-a, a, -a, PED, zt, J, 1); p.furada(-a, a, a, PED, zt, J, -1, dx=.3); p.furada(-a, a, -a, PED, zt, J[:3], 1, dx=.6, eixo=1); p.furada(-a, a, a, PED, zt, J[:3], -1, dx=.8, eixo=1)
    for s in (-1, 1):
        for x in (-.92, 0, .92): p.viga(x-.3, x+.3, *sorted((s*(a-.05), s*(a+.04))), 5.8, 5.92, r, True); p.viga(*sorted((s*(a-.05), s*(a+.04))), x-.3, x+.3, 5.8, 5.92, r, True)
    for i in range(7):
        q = -a+.2+i*(2*a-.4)/6
        for s in (-1, 1): p.viga(q-.06, q+.06, *sorted((s*(a-.1), s*2.36)), zt-.16, zt-.02, r, True); p.viga(*sorted((s*(a-.1), s*2.36)), q-.06, q+.06, zt-.16, zt-.02, r, True)
    telhado(p, 2.45, zt+.04, 1.05, r); return p.objeto(col)

def portao():
    """Batentes, verga, passagem com merlões e duas folhas abertas para fora. Vão livre de 7 u em X; altura livre 4,4."""
    r, p = Random(3), Peca('Portao'); v = 3.5; z = 4.4
    for s in (-1, 1):
        for y in (-1.05, 1.05): p.viga(*sorted((s*(v-.02), s*(v+.40))), y-.2, y+.2, -.2, z, r); p.caixa(*sorted((s*(v-.10), s*(v+.5))), y-.32, y+.32, -.3, .22, PEDRA, 3.4, (.2, .3), .03, 'b')
    for y in (-1.05, 0, 1.05): p.viga(-v-.7, v+.7, y-.2, y+.2, z, z+.42, r, y == 0)
    for i in range(15): x = -v+.1+i*(2*v-.2)/14; p.viga(x-.21, x+.21, -1.32, 1.32, z+.42, z+.52, r, i % 3 == 0)
    a, b = z+.52, z+1.5; p.furada(-v-.7, v+.7, -1.12, a, b, [(x-.08, x+.08, a+.3, a+.75) for x in (-3, -1, 1, 3)], 1); p.furada(-v-.7, v+.7, 1.12, a, b, [], -1, dx=.4)
    for q in (-1.12, 1.12): p.plano([(-v-.7, q, b), (v+.7, q, b), (v+.7, q-math.copysign(.42, q), b), (-v-.7, q-math.copysign(.42, q), b)][::int(-math.copysign(1, q))], ADOBE); p.plano([(-v-.7, q-math.copysign(.42, q), a), (v+.7, q-math.copysign(.42, q), a), (v+.7, q-math.copysign(.42, q), b), (-v-.7, q-math.copysign(.42, q), b)][::int(math.copysign(1, q))], ADOBE)
    p.plano([(-v-.7, -1.1, a+.02), (v+.7, -1.1, a+.02), (v+.7, 1.1, a+.02), (-v-.7, 1.1, a+.02)], ADOBE)
    for i in range(4):
        x = -3+2*i
        for s in (-1, 1): p.caixa(x-.6, x+.6, *sorted((s*1.12, s*.70)), b, b+.5, ADOBE, topo=.035, sem='b')
    for s in (-1, 1):                                                              # folhas de tábuas, travessas e cravos
        x0, x1 = sorted((s*(v-.06), s*(v+.06)))
        for i in range(8): y = -1.35-i*.42; p.viga(x0, x1, y-.41, y, .12, 4.2+r.uniform(-.03, .03), r, i % 3 == 1)
        for zz in (.7, 2.1, 3.5):
            p.viga(*sorted((s*(v-.16), s*(v-.05))), -4.66, -1.38, zz-.13, zz+.13, r, True)
            for i in range(8): y = -1.56-i*.42; p.caixa(*sorted((s*(v-.19), s*(v-.15))), y-.035, y+.035, zz-.035, zz+.035, PEDRA, 40, (.3, .02))
    return p.objeto(col)

def obra():
    """Conserto do adobe: tijolos secando e empilhados, forma, monte de barro, cesto de palha e escada. Encosta no muro (para +Y)."""
    r, p = Random(11), Peca('Obra'); k = (.46, .30, .11)
    def tijolo(x, y, z, vira=0): a, b = (k[0], k[1]) if not vira else (k[1], k[0]); p.caixa(x-a/2, x+a/2, y-b/2, y+b/2, z, z+k[2], ADOBE, 2.6, (r.random(), r.random()), .012, 'b')
    for z in range(7):
        for i in range(4 if z < 5 else 2):
            for j in range(2): tijolo(-2.2+i*.49+r.uniform(-.02, .02), -.5+j*.33+r.uniform(-.015, .015), z*.115)
    for i in range(6):
        for j in range(3): tijolo(-.1+i*.62+r.uniform(-.03, .03), -2.5+j*.46+r.uniform(-.03, .03), .01)
    x, y = 2.5, -1.0; n = 12                                                        # barro com palha
    for (R0, z0), (R1, z1) in (((.85, 0), (.72, .22)), ((.72, .22), (.36, .40)), ((.36, .40), (.02, .44))):
        for i in range(n):
            f = lambda R, z, i: (x+R*(1+.08*math.sin(i % n*2.1))*math.cos(2*math.pi*i/n), y+R*.8*math.sin(2*math.pi*i/n), z)
            p.plano([f(R0, z0, i), f(R0, z0, i+1), f(R1, z1, i+1), f(R1, z1, i)], ADOBE, 5, (.05, .4))
    fx, fy = 3.75, -2.1                                                             # forma de madeira, no fim da fileira
    for s in (-1, 1): p.viga(fx-.36, fx+.36, fy+s*.18-.025, fy+s*.18+.025, .01, .14, r); p.viga(fx+s*.25-.025, fx+s*.25+.025, fy-.16, fy+.16, .01, .14, r)
    o0 = len(p.v)                                                                   # escada encostada no muro
    for s in (-1, 1): p.viga(.55+s*.26-.04, .55+s*.26+.04, -.05, .05, -.05, 5.3, r)
    for i in range(12): z = .35+i*.41; p.viga(.55-.24, .55+.24, -.03, .03, z-.03, z+.03, r, True)
    t = math.radians(16); y0 = -.55
    for q in range(o0, len(p.v)): X, Y, Z = p.v[q]; p.v[q] = (X, y0+Y*math.cos(t)+Z*math.sin(t), Z*math.cos(t)-Y*math.sin(t))
    return p.objeto(col)

O = [muro('Muro-A', 1), muro('Muro-B', 2), muro('Muro-C', 6), torre(), portao(), obra()]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'muralhas-longas.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
bpy.ops.wm.save_as_mainfile(filepath=str(SAIDA/'muralhas-longas.blend'))
if RENDER:
    S = bpy.context.scene
    for i, o in enumerate(O[:3]): o.location.x = (i-1)*L-9
    O[3].location = (-9-9-2.2, 0, 0); O[4].location = (4.7+.0, 0, 0); O[5].location = (-9, -1.9, 0)
    e = O[0].copy(); e.location.x = 11.5; S.collection.objects.link(e)
    g = bpy.data.meshes.new('chao'); g.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); mt = bpy.data.materials.new('c'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.42, .30, .17, 1); g.materials.append(mt); S.collection.objects.link(bpy.data.objects.new('chao', g))
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3.4; l.angle = .02; lo = bpy.data.objects.new('sol', l); lo.rotation_euler = (.75, .15, -.6); S.collection.objects.link(lo)
    W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.62, .76, .92, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .7; S.world = W
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); S.camera = c; S.view_settings.view_transform = 'Standard'
    try: S.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError: pass
    S.render.resolution_x, S.render.resolution_y = 1100, 620
    for n, p, a, f in (('geral', (-6, -24, 9), (-5, 0, 2.2), 32), ('perto', (-14.5, -7.5, 1.9), (-9, 0, 2.6), 26), ('portao', (5, -15, 3), (4.7, 0, 2.9), 32), ('torre', (-27, -9, 6), (-20, 0, 3.8), 32)):
        c.location = p; c.rotation_euler = (Vector(a)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = f; S.render.filepath = str(SAIDA/f'renders/{n}.png'); bpy.ops.render.render(write_still=True)
