"""Santuário de Aglauro (prancha C03; D-182): pé da encosta com nicho talhado, dois altares e ofertas. A gruta é da rocha da Acrópole.
X = leste, Y = norte, Z para cima; origem no altar de fora (126,1; 78,2 no jogo), no chão. A frente olha para leste (+X).
  blender.exe -b --factory-startup --python fonte/gerar_aglauro.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); _l = lambda n: (AQUI.parent/n).read_text(encoding='utf-8'); TRI, ODE = _l('gerar_tripodes.py'), _l('gerar_odeao.py')
exec(compile(TRI.split('# ================= recinto')[0], str(AQUI), 'exec'))
exec('rng = np.random.default_rng(93)'+ODE.split('rng = np.random.default_rng(93)')[1].split('M, F, H =')[0])
rng = np.random.default_rng(97); t = mist(base('B9A483'), cor('CDB994'), deg(onda(60), -1, 1.4)); t = mist(t, cor('9C866A'), .55*deg(onda(30), .5, 1.9)); t = mist(t, cor('7E6B54'), .5*deg(onda(6), 1.4, 2.5)); ROCHA = material('Rocha da encosta', t*(1+.05*onda(9)+.04*onda(2.5))[..., None]); ROCHA2 = material('Rocha da encosta escura', t*.84*(1+.06*onda(12)+.04*onda(3))[..., None])
rng = np.random.default_rng(98); NEGRO = material('Verniz negro', base('2E211A')*(1+.05*onda(6))[..., None])

# ================= rocha talhada =================
p, r = Peca(), Random(1203); Y0, Y1, Z1 = -5.0, 4.7, 4.95; NY, NZ, NW, NH = 1.85, .82, .5, .86                     # nicho: centro, base, meia largura, altura
CE = [(Y0+.5+i*1.42+(j%2)*.7+r.uniform(-.35, .35), .25+j*1.12+r.uniform(-.3, .3), r.uniform(.15, .95), r.uniform(-.38, .38), r.uniform(-.55, .10), r.choice((0, 0, 1)), r.random(), r.random()) for i in range(7) for j in range(5)]
PF = ((-.3, -.80), (0, -.86), (1, -1.22), (2, -1.66), (3, -2.0), (4, -2.3), (4.95, -2.95))
def perfil(z):
    for (a, u), (b, v) in zip(PF, PF[1:]):
        if z <= b: return u+(v-u)*(z-a)/(b-a)
    return PF[-1][1]
sm = lambda t: (lambda q: q*q*(3-2*q))(max(0, min(1, t)))
def dono(y, z): return max(CE, key=lambda q: q[2]+q[3]*(y-q[0])+q[4]*(z-q[1])-.85*max(abs(y-q[0])+.35*abs(z-q[1]), abs(z-q[1])))
def frente(y, z):
    c, d, h, a, b = dono(y, z)[:5]; o = h+a*(y-c)+b*(z-d)-.85*max(abs(y-c)+.35*abs(z-d), abs(z-d)); x = min(perfil(z)-.12+max(-.4, o), -.52)
    e = .5*math.sin(z*1.7)+.3*math.sin(z*3.9+1); f = sm((y-Y0-.6-e-.32*z)/.8)*sm((Y1-.5+e*.6-.2*z-y)/.8); x -= (1-f)*2.8
    d = max(abs(y-NY)-NW, abs(z-NZ-NH/2)-NH/2); k = 1-sm((d-.14)/.22); return x+(-.80+.025*math.sin(y*9+z*7)-x)*k                       # em volta do nicho a rocha foi aparada
PT, k = [], 0                                                                                                           # pontos soltos ligados em triângulos: faces grandes e irregulares
CN = [(NY-NW, NZ), (NY+NW, NZ), (NY+NW, NZ+NH), (NY-NW, NZ+NH)]; MO = [(NY+a*(NW+.15), NZ+NH/2+b*(NH/2+.15)) for a, b in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]
for j in range(11):
    z = -.3+j*(Z1+.3)/10
    for i in range(19):
        y = Y0+(i+.5*(j%2))*.54; b_ = j in (0, 10); y += r.uniform(-.17, .17); w = z if b_ else z+r.uniform(-.17, .17)
        if max(abs(y-NY)-NW, abs(w-NZ-NH/2)-NH/2) > .32: PT.append((y, w))
PT = CN+MO+PT; from mathutils.geometry import delaunay_2d_cdt
VV, _, FF, *_ = delaunay_2d_cdt([Vector(q) for q in PT], [(0, 1), (1, 2), (2, 3), (3, 0)], [], 0, 1e-5)
def no(q):
    y, z = q; d = max(abs(y-NY)-NW, abs(z-NZ-NH/2)-NH/2); return (-.80 if d < .01 else frente(y, z)+(.06 if d < .2 else random_[(round(y, 3), round(z, 3))]), y, z)
random_ = {(round(q[0], 3), round(q[1], 3)): r.uniform(-.13, .13) for q in VV}
for f_ in FF:
    q = [VV[i] for i in f_]; m = sum((Vector(a) for a in q), Vector((0, 0)))/3
    if abs(m.x-NY) < NW and NZ < m.y < NZ+NH: continue
    P = [no(a) for a in q]; n_ = (Vector(P[1])-Vector(P[0])).cross(Vector(P[2])-Vector(P[0])); p.plano(P if n_.x > 0 else P[::-1], ROCHA2 if r.random() < .3 else ROCHA, 2.2, (0, 0))
T1 = sorted([q for q in VV if abs(q[1]-Z1) < 1e-4], key=lambda q: q[0])
for A, B in zip(T1, T1[1:]): A, B = no(A), no(B); p.plano([A, B, (B[0]-1.1, B[1], Z1+.05), (A[0]-1.1, A[1], Z1+.05)], ROCHA, 2.2, (0, 0))
FU = -1.26; a, b, c, d = NY-NW, NY+NW, NZ, NZ+NH; X = -.80; I = [(FU, a+.05, c), (FU, b-.05, c), (FU, b-.05, d-.06), (FU, a+.05, d-.06)]; O_ = [(X, a, c), (X, b, c), (X, b, d), (X, a, d)]   # fundo e lados do nicho
p.plano(I, ROCHA, 2, (.3, .2)); [p.plano([O_[k], O_[(k+1) % 4], I[(k+1) % 4], I[k]], ROCHA, 2, (.5, .1)) for k in range(4)]
p.bloco(FU, X+.10, a-.06, b+.06, NZ-.11, NZ+.012, r, .02)                                                               # soleira de calcário
p.objeto('Aglauro rocha')

# ================= altares, ofertas, pedras e plantas =================
p, r = Peca(), Random(1204)
def altar(x, y, z, k=1):
    p.bloco(x-.43*k, x+.43*k, y-.53*k, y+.53*k, z-.2, z+.1*k, r, .02); p.bloco(x-.38*k, x+.38*k, y-.48*k, y+.48*k, z+.1*k, z+.17*k, r, .02); p.bloco(x-.31*k, x+.31*k, y-.41*k, y+.41*k, z+.17*k, z+.68*k, r, .012)
    p.bloco(x-.35*k, x+.35*k, y-.45*k, y+.45*k, z+.68*k, z+.74*k, r, .015); p.bloco(x-.41*k, x+.41*k, y-.51*k, y+.51*k, z+.74*k, z+.85*k, r, .02); torno(x, y, z+.85*k, [(.07, 0), (.1, .015), (.15, .06), (.16, .075), (.13, .07), (0, .03)], BARRO, 16)
altar(0, 0, .02); altar(-4.4, 0, 5.24, 1.12)
def alca(x, y, z, L, g=.03, mat=None):
    for s in (-1, 1): P = [(x, y+s*a, z+b) for a, b in L]; [viga(u, v, g, g*.8, mat or NEGRO) for u, v in zip(P, P[1:])]
def anfora_(x, y, z, k):
    F = lambda L: [(a*k, b*k) for a, b in L]
    torno(x, y, z, F([(0, 0), (.115, 0), (.12, .03), (.07, .06), (.075, .08)]), NEGRO, 20); torno(x, y, z, F([(.075, .08), (.15, .22), (.2, .34)]), NEGRO, 20); torno(x, y, z, F([(.2, .34), (.225, .42), (.228, .50), (.215, .56)]), BARRO, 20); torno(x, y, z, F([(.215, .56), (.17, .635), (.1, .685), (.075, .72), (.07, .84)]), NEGRO, 20); torno(x, y, z, F([(.07, .84), (.115, .87), (.12, .905), (.09, .905), (.06, .8), (0, .78)]), BARRO, 20)
    for q in range(12):                                                                                                 # faixa pintada: figuras em volta do bojo
        a = 6.28319*q/12; e = Vector((math.cos(a), math.sin(a), 0)); l = Vector((-math.sin(a), math.cos(a), 0)); c = Vector((x, y, z))+e*.2315*k
        for L in (((-.022, .355), (.022, .355), (.03, .43), (.02, .485), (-.02, .485), (-.03, .43)), ((-.016, .495), (.016, .495), (.018, .525), (0, .54), (-.018, .525))): p.plano([c+l*u*k-e*(abs(v-.47)*.16)*k+Vector((0, 0, v*k)) for u, v in L], NEGRO)
    alca(x, y, z, F([(.16, .64), (.2, .72), (.19, .80), (.075, .82)]), .032*k)
def jarro_(x, y, z, k):
    F = lambda L: [(a*k, b*k) for a, b in L]; torno(x, y, z, F([(0, 0), (.1, 0), (.105, .02), (.09, .04), (.17, .16), (.19, .25)]), BARRO, 18); torno(x, y, z, F([(.19, .25), (.188, .29), (.175, .33)]), NEGRO, 18); torno(x, y, z, F([(.175, .33), (.12, .4), (.07, .45), (.065, .52), (.1, .57), (.095, .58), (.05, .5), (0, .49)]), BARRO, 18)
    P = [(x+a*k*.7, y+a*k*.7, z+b*k) for a, b in ((.16, .36), (.21, .46), (.17, .56), (.09, .56))]; [viga(u, v, .03*k, .025*k, BARRO) for u, v in zip(P, P[1:])]
def tigela(x, y, z, k): torno(x, y, z, [(0, 0), (.06*k, 0), (.065*k, .02*k), (.14*k, .06*k), (.185*k, .12*k), (.175*k, .12*k), (.12*k, .06*k), (0, .04*k)], BARRO, 18)
anfora_(-.12, .86, .03, 1.05); jarro_(.12, 1.22, .02, .95); jarro_(-.2, -.95, .05, .8); tigela(.18, -.8, .02, .9)
tigela(-.98, NY-.24, NZ+.012, .85); jarro_(-1.05, NY+.3, NZ+.012, .42)
for a, b in ((-.9, -.02), (-.84, .08)): torno(a, NY+b, NZ+.012, [(0, 0), (.045, .005), (.055, .025), (.035, .045), (0, .05)], TERRA, 10)      # pãezinhos
for k in range(20):                                                                                                      # coroa de folhas pendurada no fundo
    a = 6.28319*k/20; c = Vector((FU+.03, NY+.02+math.cos(a)*.19, NZ+.47+math.sin(a)*.19))
    for f in (-.7, 0, .7): d = Vector((.25, math.cos(a+1.57+f), math.sin(a+1.57+f)))*.1; l = Vector((.02, -d.z, d.y))*.3; q = [c, c+d*.5+l, c+d, c+d*.5-l]; w_ = .25+r.uniform(.04, .16); UV = [(w_, .12), (w_+.02, .5), (w_, .97), (w_, .5)]; p.face(q, UV, FOLHA); p.face(q[::-1], UV[::-1], FOLHA)
anfora_(-4.25, 1.15, 5.24, .85); jarro_(-4.0, -1.05, 5.24, .85)
for i, a in enumerate(((-.55, -2.3, 0, .55, .5, .5), (-.35, -3.15, 0, .42, .5, .36), (-.5, 3.1, 0, .5, .45, .46), (-.2, 3.7, 0, .3, .28, .24), (-.45, -1.55, 0, .26, .24, .2), (-.42, 1.0, 0, .2, .2, .14), (3.4, 1.55, 0, .34, .3, .24), (4.6, 1.75, 0, .22, .2, .16), (2.1, -2.0, 0, .18, .16, .12), (1.2, 2.35, 0, .16, .15, .1), (-2.5, -2.0, 4.85, .4, .4, .3), (-2.6, 2.3, 4.85, .45, .4, .34))): rocha(*a, 1200+i)
for i in range(46):                                                                                                      # cascalho
    x, y = r.uniform(-.4, 3.8), r.uniform(-1.7, 2.6); R = r.uniform(.03, .075); z = .035; q = [(x+R*math.cos(k*1.2566+i)*r.uniform(.8, 1.2), y+R*math.sin(k*1.2566+i), z) for k in range(5)]; m = (x, y, z+R*.55); [p.plano([q[k], q[(k+1) % 5], m], PEDRA if i % 3 else ROCHA) for k in range(5)]
for y, z, R in ((-3.0, .9, .42), (-2.2, 2.2, .4), (-1.0, 3.2, .36), (.2, 2.1, .34), (.9, 3.7, .4), (2.6, 2.6, .44), (3.2, 1.3, .4), (-.4, 4.9, .4), (1.6, 4.9, .36), (-1.8, 4.9, .42), (3.0, 4.2, .4)): folhas(frente(y, z)-.05, y, z, R, 19)
for a in ((-.15, -2.7, 0, .46, 20), (-.1, 2.75, 0, .42, 18), (-.05, -1.9, 0, .32, 14), (3.1, 1.75, 0, .4, 17), (4.2, 1.4, 0, .34, 14), (-.3, 3.45, 0, .4, 17), (1.7, 2.45, 0, .3, 12)): folhas(*a)
for a in ((2.7, 1.55, 0, .34, 16), (.75, 2.3, 0, .3, 14), (.15, -2.35, 0, .3, 14)): lavanda(*a)
p.objeto('Aglauro altares')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'aglauro.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
