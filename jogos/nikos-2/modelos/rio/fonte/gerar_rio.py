"""Rios de Atenas (prancha "Águas e portões de Atenas"): ponte de pedra das procissões, três pontes de madeira com encontros de pedra, pedras roladas,
juncos, espadanas e loendro florido. Unidade = 1 u do jogo; Z para cima; nas pontes X = a rua, base 0 = chão da rua.
  blender.exe -b --factory-startup --python fonte/gerar_rio.py [-- render]"""
import bpy, sys, math
import numpy as np
from pathlib import Path
from random import Random
from mathutils import Vector, noise
AQUI = Path(__file__).resolve(); SAIDA = AQUI.parents[1]; TEX = AQUI.parent/'texturas'; RENDER = 'render' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
Q = 512; rng = np.random.default_rng(415)
def onda(e, ex=None):
    f = np.fft.fft2(rng.standard_normal((Q, Q))); k = np.fft.fftfreq(Q); ex = ex or e
    r = np.real(np.fft.ifft2(f*np.exp(-2*(math.pi**2)*((k[None]*ex)**2+(k[:, None]*e)**2)))); return r/r.std()
cor = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])
mist = lambda a, b, t: a*(1-t[..., None])+b*t[..., None]
def deg(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def material(nome, img=None):
    p = TEX/(nome+'.jpg')
    if img is not None:
        im = bpy.data.images.new(nome, Q, Q); o = np.ones((Q, Q, 4), np.float32); o[..., :3] = np.clip(img, 0, 1); im.pixels.foreach_set(o.ravel())
        im.filepath_raw = str(p); im.file_format = 'JPEG'; im.save(quality=88); bpy.data.images.remove(im)
    im = bpy.data.images.load(str(p)); im.pack(); m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .95; return m
base = lambda h: np.broadcast_to(cor(h), (Q, Q, 3))
t = mist(base('A9A08E'), cor('C9C0AC'), deg(onda(40), -1, 1.4)); t = mist(t, cor('857D6E'), .6*deg(onda(24), .7, 1.9)); t = mist(t, cor('B79F78'), .45*deg(onda(34), .8, 1.9))
t = mist(t, cor('6E675B'), .5*deg(onda(4), 1.7, 2.6)); PEDRA = material('Pedra do rio', t*.80*(1+.05*onda(5)+.03*onda(1.5))[..., None])
JUNTA = material('Junta escura', base('43321F')*(1+.05*onda(5))[..., None])
# folhas: quatro colunas com degradê do pé (embaixo) à ponta: junco, espadana, loendro e flor
yy, xx = np.mgrid[0:Q, 0:Q]; t = np.zeros((Q, Q, 3))
for i, (a, b) in enumerate((('4E6B2B', '9DB557'), ('5B7A31', 'B7C26A'), ('3F6233', '6F9450'), ('C95F78', 'F3B3BF'))):
    f = (xx//128) == i; g = deg(yy/Q, 0, 1); t[f] = mist(base(a), cor(b), g)[f]
FOLHA = material('Folhas da margem', t*(1+.07*onda(26, 3))[..., None]); MAD = material('Madeira castanha')

class Peca:
    def __init__(s, nome): s.nome, s.v, s.f, s.uv, s.m, s.mats, s.liso = nome, [], [], [], [], [], False
    def face(s, P, U, mat):
        if mat not in s.mats: s.mats.append(mat)
        o = len(s.v); s.v += [tuple(p) for p in P]; s.f.append(list(range(o, o+len(P)))); s.uv += U; s.m.append(s.mats.index(mat))
    def plano(s, P, mat, e=2.0, d=(0, 0)):
        P = [Vector(p) for p in P]; n = (P[1]-P[0]).cross(P[2]-P[0]); ax = max(range(3), key=lambda a: abs(n[a])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        s.face(P, [(p[a]/e+d[0], p[b]/e+d[1]) for p in P], mat)
    def prisma(s, base, z0, z1, mat, e=2.0, d=(0, 0), enc=0, sem='b'):
        """Bloco de base qualquer (anti-horária); enc = quanto o topo encolhe em direção ao centro."""
        c = sum((Vector(p) for p in base), Vector((0, 0)))/len(base); A = [(*p, z0) for p in base]; T = [(*(Vector(p)+(c-Vector(p)).normalized()*enc), z1) for p in base]; n = len(base)
        for i in range(n): j = (i+1) % n; s.plano([A[i], A[j], T[j], T[i]], mat, e, d)
        s.plano(T, mat, e, d)
        if 'b' not in sem: s.plano(A[::-1], mat, e, d)
    def viga(s, a, b, lar, alt, r, lados=4):
        """Madeira de a até b (3D), com o veio no comprimento."""
        a, b = Vector(a), Vector(b); u = (b-a).normalized(); lado = (u.cross(Vector((0, 0, 1))) if abs(u.z) < .9 else Vector((0, 1, 0))).normalized(); cima = lado.cross(u).normalized(); L = (b-a).length; q, k = r.random()*.7, r.random()
        if lados != 4:                                                                      # espiga: fuso de seis lados, castanho-escuro
            for t0, t1, r0, r1 in ((0, .12, .4, 1), (.12, .85, 1, 1), (.85, 1, 1, .1)):
                for i in range(lados): A = [math.tau*(i+j)/lados for j in (0, 1)]; f = lambda t, rr, w: a+(b-a)*t+(lado*math.cos(w)+cima*math.sin(w))*lar/2*rr; s.face([f(t0, r0, A[0]), f(t0, r0, A[1]), f(t1, r1, A[1]), f(t1, r1, A[0])], [(.80, .1), (.82, .1), (.82, .4), (.80, .4)], JUNTA)
            return
        c = [[p+lado*x*lar/2+cima*y*alt/2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
        for i in range(4): j = (i+1) % 4; w = .06+.1*(i % 2); s.face([c[0][i], c[0][j], c[1][j], c[1][i]], [(q, k), (q+w, k), (q+w, k+L/1.8), (q, k+L/1.8)], MAD)
        s.face(c[0][::-1], [(q, k), (q+.05, k), (q+.05, k+.05), (q, k+.05)], MAD); s.face(c[1], [(q, k), (q+.05, k), (q+.05, k+.05), (q, k+.05)], MAD)
    def objeto(s, col=None):
        m = bpy.data.meshes.new(s.nome); m.from_pydata(s.v, [], s.f); uv = m.uv_layers.new(name='UVMap')
        for i, q in enumerate(s.uv): uv.data[i].uv = q
        for mt in s.mats: m.materials.append(mt)
        for p, i in zip(m.polygons, s.m): p.material_index = i; p.use_smooth = s.liso
        o = bpy.data.objects.new(s.nome, m); bpy.context.scene.collection.objects.link(o); m.validate(); print('PECA', s.nome, sum(len(p.vertices)-2 for p in m.polygons), 'triangulos'); return o

DECK = .28
def ponte(nome, larg, meio, rel, semente):
    """meio = meio vão ao longo da rua; rel = ângulo do rio em relação à rua. O tabuleiro acompanha a direção do rio nas pontas."""
    p, r = Peca('Ponte-'+nome), Random(semente); a = math.radians(rel); sen = abs(math.sin(a)); k = -math.cos(a)/math.sin(a); H = larg/2      # k: deslocamento em X por unidade de Y (Blender)
    X = lambda x, y: x+k*y
    for sd in (-1, 1):                                                                     # encontros: fiadas de blocos, face para a água paralela ao rio
        x0, x1 = 1.22/sen, meio+.1; Y = H+.28
        n_ = [(X(sd*x, yy), yy) for x, yy in ((x0+.05, -Y+.04), (x1-.04, -Y+.04), (x1-.04, Y-.04), (x0+.05, Y-.04))]; p.prisma(n_ if sd > 0 else n_[::-1], -1.25, -.02, JUNTA)
        for f, (z0, z1) in enumerate(((-1.25, -.82), (-.82, -.42), (-.42, .0))):
            y = -Y; av = .05*(2-f)
            while y < Y-.05:
                w = min(r.uniform(.6, 1.05), Y-y); w = Y-y if Y-y-w < .35 else w; g = .012; rec = r.uniform(-.03, .03)
                xs = [(sd*(x0-av+rec), y+g), (sd*x1, y+g), (sd*x1, y+w-g), (sd*(x0-av+rec), y+w-g)]; q = [(X(x, yy), yy) for x, yy in xs]
                p.prisma(q if sd > 0 else q[::-1], z0+g, z1-g, PEDRA, 1.7, (r.random(), r.random()), .018); y += w
        for s in (-1, 1):                                                                  # muretas de pedra onde o corrimão começa
            for z0, z1, e in ((-.05, .30, 0), (.30, .62, .05)):
                xs = [(sd*(meio-.75+e), s*(H-.17)-.24), (sd*(meio+.12-e), s*(H-.17)-.24), (sd*(meio+.12-e), s*(H-.17)+.24), (sd*(meio-.75+e), s*(H-.17)+.24)]; q = [(X(x, s*(H-.17))+(0), yy) for x, yy in xs]
                p.prisma(q if sd > 0 else q[::-1], z0, z1, PEDRA, 1.7, (r.random(), r.random()), .035)
        y = -H+.02                                                                         # soleira de pedra em rampa, para subir no tabuleiro
        while y < H-.05:
            w = min(r.uniform(.6, .95), H-.02-y); w = H-.02-y if H-.02-y-w < .3 else w; b0, b1 = X(sd*(meio-.02), y+.01), X(sd*(meio-.02), y+w-.01); c0, c1 = X(sd*(meio+.75), y+.01), X(sd*(meio+.75), y+w-.01); d = (r.random(), r.random())
            T = [(b0, y+.01, DECK-.01), (c0, y+.01, .015), (c1, y+w-.01, .015), (b1, y+w-.01, DECK-.01)]; p.plano(T if sd > 0 else T[::-1], PEDRA, 1.7, d); y += w
    n = max(3, round(larg/1.2))
    for i in range(n+1): y = -H+.16+i*(larg-.32)/n; p.viga((X(-meio+.1, y), y, DECK-.2), (X(meio-.1, y), y, DECK-.2), .2, .26, r)                                  # longarinas
    x = -meio
    while x < meio-.02:                                                                    # pranchas atravessadas, na direção do rio
        w = min(r.uniform(.24, .33), meio-x); w = meio-x if meio-x-w < .12 else w; xm = x+w/2; zz = DECK-.035+r.uniform(-.012, .006)
        c = [(xm-w/2+.008, -H-.05), (xm+w/2-.008, -H-.05), (xm+w/2-.008, H+.05), (xm-w/2+.008, H+.05)]; c = [(X(a_, b_), b_) for a_, b_ in c]; q, e = r.random()*.7, r.random(); C = larg/1.8
        lo, hi = [(*v, zz-.035) for v in c], [(*v, zz+.035) for v in c]
        p.face(hi, [(q, e), (q+.16, e), (q+.16, e+C), (q, e+C)], MAD); p.face([lo[0], lo[1], hi[1], hi[0]], [(q, e), (q+.16, e), (q+.16, e+.04), (q, e+.04)], MAD); p.face([lo[2], lo[3], hi[3], hi[2]], [(q, e), (q+.16, e), (q+.16, e+.04), (q, e+.04)], MAD); p.face(lo[::-1], [(q, e), (q+.16, e), (q+.16, e+C), (q, e+C)], MAD); x += w
    for s in (-1, 1):                                                                      # corrimão: postes e duas travessas
        y = s*(H-.15); N = max(4, round(2*meio/1.45)); xs = [-meio+.35+i*(2*meio-.7)/N for i in range(N+1)]
        for x_ in xs: p.viga((X(x_, y), y, DECK-.05), (X(x_, y)+r.uniform(-.01, .01), y, DECK+.98), .13, .13, r)
        for z in (.52, .93): p.viga((X(xs[0]-.18, y), y+s*.0, DECK+z), (X(xs[-1]+.18, y), y, DECK+z+r.uniform(-.015, .015)), .09, .11, r)
    return p.objeto()

def ponte_pedra(nome, larg, meio, rel, semente):
    """Ponte da estrada das procissões: de pedra, com um arco baixo e uma trinca (é a ponte discutida na assembleia da Pnyx)."""
    p, r = Peca('Ponte-'+nome), Random(semente); a = math.radians(rel); sen = abs(math.sin(a)); k = -math.cos(a)/math.sin(a); H = larg/2; F = meio+.1; xr = 1.32/sen; N = 11
    X = lambda x, y: x+k*y; arco = lambda x: -.78+.84*math.sqrt(max(0, 1-(x/xr)**2)); fora = lambda x: arco(x)+.0
    A = [(xr*math.cos(math.pi*(1-i/N)), -.78+.84*math.sin(math.pi*i/N)) for i in range(N+1)]; R = [(x*1.13, -.78+(z+.78)*1.0+.17*math.sin(math.pi*i/N)) for i, (x, z) in enumerate(A)]
    for s in (-1, 1):
        y = s*H; q = lambda P, yy: [(X(x, yy), yy, z) for x, z in P]
        for i in range(N):                                                                 # aduelas do arco, um pouco salientes
            P = [A[i], A[i+1], R[i+1], R[i]]; e = .02; m = (sum(v[0] for v in P)/4, sum(v[1] for v in P)/4); P = [(v[0]+(m[0]-v[0])*e*2, v[1]+(m[1]-v[1])*e*2) for v in P]; T = q(P, y+s*.05); p.plano(T if s < 0 else T[::-1], PEDRA, 1.7, (r.random(), r.random()))
            T = [(X(R[i][0], y), y, R[i][1]), (X(R[i][0], y+s*.05), y+s*.05, R[i][1]), (X(R[i+1][0], y+s*.05), y+s*.05, R[i+1][1]), (X(R[i+1][0], y), y, R[i+1][1])]; p.plano(T if s > 0 else T[::-1], JUNTA)
        C = sorted({-F, F, *[v[0] for v in A]})                                               # fundo escuro atrás das juntas
        for c0, c1 in zip(C, C[1:]): b0, b1 = (arco(c) if abs(c) < xr+.001 and abs(c0+c1)/2 < xr else -1.25 for c in (c0, c1)); T = q([(c0, b0), (c1, b1), (c1, .29), (c0, .29)], y-s*.035); p.plano(T if s < 0 else T[::-1], JUNTA)
        Z = (-1.25, -.80, -.36, .04, .30)                                                  # paredes laterais em fiadas; a de cima passa sobre o arco
        for f in range(4):
            x = -F
            while x < F-.02:
                w = min(r.uniform(.55, .95), F-x); w = F-x if F-x-w < .3 else w; z0, z1 = Z[f], Z[f+1]; x0, x1 = x+.008, x+w-.008; x += w
                cortes = sorted({x0, x1, *[c for c in [v[0] for v in A] if x0 < c < x1]}); d = (r.random(), r.random()); av = y+s*r.uniform(-.012, .012)
                for c0, c1 in zip(cortes, cortes[1:]):
                    b0, b1 = (max(z0+.008, arco(c)) if abs(c) < xr else z0+.008 for c in (c0, c1))
                    if min(b0, b1) >= z1-.01: continue
                    T = q([(c0, min(b0, z1-.008)), (c1, min(b1, z1-.008)), (c1, z1-.008), (c0, z1-.008)], av); p.plano(T if s < 0 else T[::-1], PEDRA, 1.7, d)
        x = -F                                                                             # muretas: blocos em pé e uma capa de lajes
        while x < F-.02:
            w = min(r.uniform(.7, 1.1), F-x); w = F-x if F-x-w < .4 else w; y0, y1 = s*(H-.15)-.15, s*(H-.15)+.15; d = (r.random(), r.random()); ym = s*(H-.15)
            B = [(X(x+.008, ym), y0), (X(x+w-.008, ym), y0), (X(x+w-.008, ym), y1), (X(x+.008, ym), y1)]; p.prisma(B, .28, .86+r.uniform(-.015, .015), PEDRA, 1.7, d, .012)
            B = [(X(x+.005, ym), y0-.04), (X(x+w-.005, ym), y0-.04), (X(x+w-.005, ym), y1+.04), (X(x+.005, ym), y1+.04)]; p.prisma(B, .86, 1.0, PEDRA, 1.7, (d[1], d[0]), .02); x += w
    for sd in (-1, 1): T = [(X(sd*F, -H), -H, -1.25), (X(sd*F, H), H, -1.25), (X(sd*F, H), H, .30), (X(sd*F, -H), -H, .30)]; p.plano(T if sd > 0 else T[::-1], PEDRA, 1.7)   # topo das paredes
    for i in range(N):                                                                     # barriga do arco
        T = [(X(A[i][0], -H), -H, A[i][1]), (X(A[i+1][0], -H), -H, A[i+1][1]), (X(A[i+1][0], H), H, A[i+1][1]), (X(A[i][0], H), H, A[i][1])]; p.plano(T[::-1], PEDRA, 1.7)
    x, L = -F, H-.3                                                                        # calçamento
    while x < F-.02:
        w = min(r.uniform(.55, .85), F-x); w = F-x if F-x-w < .3 else w; y = -L
        while y < L-.02:
            c = min(r.uniform(.6, 1.1), L-y); c = L-y if L-y-c < .35 else c; z = DECK+r.uniform(-.014, .008); d = (r.random(), r.random()); p.plano([(X(x+.012, y+.012), y+.012, z), (X(x+w-.012, y+.012), y+.012, z), (X(x+w-.012, y+c-.012), y+c-.012, z), (X(x+.012, y+c-.012), y+c-.012, z)], PEDRA, 1.7, d); y += c
        x += w
    p.plano([(X(-F, -L), -L, DECK-.03), (X(F, -L), -L, DECK-.03), (X(F, L), L, DECK-.03), (X(-F, L), L, DECK-.03)], JUNTA)
    for sd in (-1, 1):                                                                     # rampa de lajes nas pontas
        y = -L
        while y < L-.05:
            w = min(r.uniform(.6, .95), L-y); w = L-y if L-y-w < .3 else w; b, c = sd*F, sd*(F+.75); T = [(X(b, y+.01), y+.01, DECK-.005), (X(c, y+.01), y+.01, .015), (X(c, y+w-.01), y+w-.01, .015), (X(b, y+w-.01), y+w-.01, DECK-.005)]; p.plano(T if sd > 0 else T[::-1], PEDRA, 1.7, (r.random(), r.random())); y += w
    for s in (-1, 1):                                                                      # a trinca: do arco até o alto da mureta, nos dois lados
        y = s*(H+.062); c = [(.34, arco(.34)-.02, .05), (.46, .10, .045), (.36, .24, .04), (.52, .42, .035), (.44, .62, .028), (.58, .84, .018), (.55, 1.0, .006)]
        for (x0, z0, l0), (x1, z1, l1) in zip(c, c[1:]): T = [(X(x0-l0/2, y), y, z0), (X(x0+l0/2, y), y, z0), (X(x1+l1/2, y), y, z1), (X(x1-l1/2, y), y, z1)]; p.plano(T if s < 0 else T[::-1], JUNTA)
    return p.objeto()

def pedra(nome, semente, forma):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1); o = bpy.context.object; o.name = o.data.name = nome; d = Vector((semente*7.3, semente*2.1, 0))
    for v in o.data.vertices:
        n = v.co.normalized(); k = 1+.30*noise.noise(n*1.1+d)+.10*noise.noise(n*2.6+d); v.co = Vector((n.x*forma[0], n.y*forma[1], n.z*forma[2]))*k
        if v.co.z < -.25*forma[2]: v.co.z = -.25*forma[2]+(v.co.z+.25*forma[2])*.3
    uv = o.data.uv_layers[0]
    for l in o.data.loops: c = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (c.x/1.6+.3*c.z, c.y/1.6+.4*c.z)
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(PEDRA); print('PECA', nome, len(o.data.polygons)); return o

def folhas(nome, semente, n, alt, larg, abre, col, seg=3, esp=.16):
    """Touceira de folhas compridas que se curvam para fora."""
    p, r = Peca(nome), Random(semente); p.liso = True; u0 = col*.25+.03
    for i in range(n):
        a = i/n*2*math.pi*1.62+r.uniform(-.3, .3); R = esp*math.sqrt(r.random()); h = alt*r.uniform(.62, 1.05); ab = abre*r.uniform(.4, 1.1)*h; d = Vector((math.cos(a), math.sin(a), 0)); lado = Vector((-d.y, d.x, 0)); b = d*R; du = r.random()*.17
        P = []
        for k in range(seg+1): t = k/seg; c = b+d*ab*t*t+Vector((0, 0, h*(t-.18*t*t*ab/h*2)-.06)); w = larg*(1-t**2.2)*.5+.004; P.append((c-lado*w, c+lado*w, t))
        for k in range(seg): p.face([P[k][0], P[k][1], P[k+1][1], P[k+1][0]], [(u0+du, P[k][2]*.98+.01), (u0+du+.02, P[k][2]*.98+.01), (u0+du+.02, P[k+1][2]*.98+.01), (u0+du, P[k+1][2]*.98+.01)], FOLHA)
    return p
def junco():
    return folhas('Junco', 3, 20, 1.05, .045, .42, 0).objeto()
def espadana():
    p, r = folhas('Espadana', 5, 13, 1.25, .085, .36, 1), Random(8)
    for i in range(3):                                                                     # hastes com a espiga castanha
        a = i*2.2; x, y = .1*math.cos(a), .1*math.sin(a); X1, Y1 = x*2.2, y*2.2; p.viga((x, y, 0), (X1, Y1, 1.25+i*.1), .02, .02, r); p.viga((X1, Y1, 1.2+i*.1), (X1*1.05, Y1*1.05, 1.40+i*.1), .036, .036, r, 6)
    return p.objeto()
def loendro():
    p, r = Peca('Loendro'), Random(21); p.liso = True
    for h in range(11):
        a = h*2.4; ab = .15+.5*math.sqrt((h+.5)/11); H = 1.75-.75*ab+r.uniform(-.12, .12); base = Vector((.08*math.cos(a), .08*math.sin(a), -.05)); topo = Vector((ab*math.cos(a), ab*math.sin(a), H)); p.viga(base, topo, .03, .03, r)
        for k in range(15):
            t = .30+.70*k/14; c = base.lerp(topo, t); b = k*2.4+h; d = Vector((math.cos(b), math.sin(b), r.uniform(.35, .9))).normalized(); lado = d.cross(Vector((0, 0, 1))).normalized(); L = r.uniform(.24, .34); w = .042; u = .53+r.random()*.16; m = c+d*L*.5+Vector((0, 0, .02))
            p.face([c, m+lado*w, c+d*L, m-lado*w], [(u, .1), (u+.03, .5), (u, .95), (u-.02, .5)], FOLHA)
        if h % 5 != 4:
            for q in range(6):                                                              # cacho de flores na ponta
                b = q*1.05+h; c = topo+Vector((.085*math.cos(b), .085*math.sin(b), .03+.05*(q % 3))); e = .062
                for w in (0, 1.2): A = Vector((math.cos(w), math.sin(w), .35)).normalized()*e; B = Vector((-math.sin(w), math.cos(w), .2)).normalized()*e; u = .80+r.random()*.12; p.face([c-A, c-B, c+A, c+B], [(u, .2), (u+.03, .6), (u, .95), (u-.02, .6)], FOLHA)
    return p.objeto()

# larg, meio vão e ângulo do rio em relação à rua: os mesmos números que o jogo calcula em cidade.js (pontes)
O = [ponte_pedra('panatenaica', 5, 4.24, -209, 1), ponte('norte', 5, 3.5, 268, 2), ponte('sagrada', 4, 3.5, -57, 3), ponte('rua_nordeste', 4, 3.5, 99, 4),
     pedra('Pedra-A', 1, (1, .82, .62)), pedra('Pedra-B', 2, (.95, .7, .5)), pedra('Pedra-C', 3, (1, .9, .42)), junco(), espadana(), loendro()]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'rio.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
bpy.ops.wm.save_as_mainfile(filepath=str(SAIDA/'rio.blend'))
if RENDER:
    S = bpy.context.scene
    for i, o in enumerate(O): o.location = ((i % 2)*13, (i//2)*11, 0) if i < 4 else (-9+(i-4)*2.2, -7, 0)
    g = bpy.data.meshes.new('chao'); g.from_pydata([(-60, -60, -1.2), (60, -60, -1.2), (60, 60, -1.2), (-60, 60, -1.2)], [], [(0, 1, 2, 3)]); S.collection.objects.link(bpy.data.objects.new('chao', g))
    g = bpy.data.meshes.new('ch2'); g.from_pydata([(-60, -9, -.02), (60, -9, -.02), (60, -5, -.02), (-60, -5, -.02)], [], [(0, 1, 2, 3)]); S.collection.objects.link(bpy.data.objects.new('ch2', g))
    l = bpy.data.lights.new('sol', 'SUN'); l.energy = 3.2; lo = bpy.data.objects.new('sol', l); lo.rotation_euler = (.75, .15, -.6); S.collection.objects.link(lo)
    W = bpy.data.worlds.new('w'); W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.62, .76, .92, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .7; S.world = W
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c); S.camera = c; S.view_settings.view_transform = 'Standard'
    try: S.render.engine = 'BLENDER_EEVEE_NEXT'
    except TypeError: pass
    S.render.resolution_x, S.render.resolution_y = 900, 520
    for n, p, a, f in (('ponte-1', (4.5, -8.5, 1.2), (3.2, -2.5, -.2), 26), ('ponte-2', (20, 3, 2.5), (13, 0, .2), 30), ('plantas', (-2.5, -13.5, 2), (-2.5, -7, .5), 26), ('ponte-3', (-9, -5, 5), (0, 0, 0), 28)):
        c.location = p; c.rotation_euler = (Vector(a)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = f; S.render.filepath = str(SAIDA/f'renders/{n}.png'); bpy.ops.render.render(write_still=True)
