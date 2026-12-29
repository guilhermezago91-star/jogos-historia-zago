"""Dois santuários da encosta sul da Acrópole, pelas pranchas C05 (Afrodite Pândemos e Peitó) e C07 (recinto oval da Ninfa); D-178.
Unidade = 1 u do jogo; Z para cima; X = leste, Y = norte; cada peça tem a origem no seu centro, no chão. Usa os materiais, blocos e rochas de gerar_calirroe.py.
  blender.exe -b --factory-startup --python fonte/gerar_santuarios.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); MOD = AQUI.parents[2]
_t = (MOD/'calirroe/fonte/gerar_calirroe.py').read_text(encoding='utf-8').replace('8D857B', '9A8C78').replace('A89F92', 'B8A98F').replace('6F6962', '7E705E').replace('55504A', '5E5345')
exec(compile(_t.split('for i, a in enumerate(((-3.1')[0], str(AQUI), 'exec'))
exec(_t[_t.index('def fiada('):_t.index('P0, P1 = ')])
def _plano(s, P, mat, e=2.0, d=(0, 0)):                                                          # normal pela face inteira: com três pontos em linha a textura saía esticada
    P = [Vector(q) for q in P]; n = sum((a.cross(b) for a, b in zip(P, P[1:]+P[:1])), Vector()); ax = max(range(3), key=lambda a: abs(n[a])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
    s.face(P, [(q[a]/e+d[0], q[b]/e+d[1]) for q in P], mat)
Peca.plano = _plano
_c = (MOD/'clepsidra/fonte/gerar_clepsidra.py').read_text(encoding='utf-8'); exec(_c[_c.index('def laje('):_c.index('malha(-2.9')])
rng = np.random.default_rng(78)
# ---- materiais próprios: telha em quatro tons, madeira, flores, barro, terra pisada
t = np.zeros((Q, Q, 3))
for i, h in enumerate(('B4532F', 'C2663C', 'A34728', 'CB7A4C')): t[(xx//128) == i] = cor(h)
t = mist(t, cor('8A3D25'), .35*deg(onda(12), .7, 2)); TELHA = material('Telha', t*(1+.05*onda(5)+.03*onda(1.5))[..., None])
t = mist(base('7A5230'), cor('94683F'), deg(onda(3, 60), -1, 1.4)); t = mist(t, cor('543620'), .6*deg(onda(2, 70), 1.1, 2.2)); MADEIRA = material('Madeira', t*(1+.03*onda(1.5))[..., None])
t = np.zeros((Q, Q, 3))
for i, h in enumerate(('D9678C', 'E88FA8', '8A6FB4', 'F0C75A')): t[(xx//128) == i] = cor(h)
FLOR = material('Flores', t*(1+.04*onda(16))[..., None])
t = mist(base('B4633C'), cor('C67B4E'), deg(onda(30), -1, 1.4)); BARRO = material('Barro', mist(t, cor('8C4526'), .5*deg(onda(14), .9, 2))*(1+.03*onda(2))[..., None])
t = mist(base('B2966A'), cor('C2A87C'), deg(onda(50), -1, 1.4)); t = mist(t, cor('957B54'), .5*deg(onda(22), .7, 2)); t = mist(t, cor('D3C09A'), .6*deg(onda(3), 1.7, 2.4)); TERRA = material('Terra pisada', t*(1+.03*onda(1.5))[..., None])

def folhas(x, y, z, R, n, der=(0, 0), tons=(0, 1, 1, 2), fino=.20):
    """Moita de folhas largas, como na Clepsidra."""
    for i in range(n):
        a = i*2.39996+r.uniform(-.2, .2); e = r.uniform(.25, 1.25); L = R*r.uniform(.7, 1.1); d = Vector((math.cos(a)*math.cos(e)+der[0], math.sin(a)*math.cos(e)+der[1], math.sin(e))).normalized(); l = d.cross(Vector((0, 0, 1))).normalized()*L*fino
        b = Vector((x, y, z)); m = b+d*L*.55+Vector((0, 0, .04*L)); f = b+d*L; u = r.choice(tons)*.25+r.uniform(.04, .16); mm = m+l.cross(d).normalized()*L*.05
        for s in (-1, 1): P = [b, m+l*s, f, mm]; p.face(P if s < 0 else P[::-1], [(u, .12), (u+.02, .5), (u, .97), (u, .5)], FOLHA)
def flores(x, y, z, R, n, tom, tam=.06):
    """Flores de cinco pétalas espalhadas por fora de uma moita."""
    for i in range(n):
        a = i*2.39996+r.uniform(-.3, .3); e = r.uniform(.35, 1.4); d = Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))); c = Vector((x, y, z))+d*R*r.uniform(.8, 1.05); l = d.cross(Vector((.1, .2, 1))).normalized(); q = l.cross(d); u = (r.choice(tom)+.5)*.25; s = tam*r.uniform(.8, 1.25)
        P = []
        for k in range(10): w = s*(1 if k % 2 == 0 else .55); P.append(c+(l*math.cos(k*.6283)+q*math.sin(k*.6283))*w+d*(.018 if k % 2 == 0 else 0))
        p.face(P, [(u+.05*math.cos(k*.6283), .5+.05*math.sin(k*.6283)) for k in range(10)], FLOR)
def lavanda(x, y, z, R, n):
    folhas(x, y, z, R*.8, n, tons=(0, 1), fino=.07)
    for i in range(n): a = r.uniform(0, 6.283); e = r.uniform(.8, 1.4); d = Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))); c = Vector((x, y, z))+d*R*.8; l = Vector((math.cos(a+1.57), math.sin(a+1.57), 0))*.028; p.face([c-l, c+l, c+d*R*.42+l*.5, c+d*R*.42-l*.5], [(.6, .4), (.65, .4), (.65, .6), (.6, .6)], FLOR); p.face([c+l, c-l, c+d*R*.42-l*.5, c+d*R*.42+l*.5], [(.6, .4), (.65, .4), (.65, .6), (.6, .6)], FLOR)
def torno(x, y, z, perfil, mat, n=16, sulco=0):
    """Peça redonda: perfil = [(raio, altura)...]."""
    d = (r.random(), r.random())
    for (r0, z0), (r1, z1) in zip(perfil, perfil[1:]):
        for i in range(n):
            a, b = 6.28319*i/n, 6.28319*(i+1)/n; P = [(x+r0*math.cos(a), y+r0*math.sin(a), z+z0), (x+r0*math.cos(b), y+r0*math.sin(b), z+z0), (x+r1*math.cos(b), y+r1*math.sin(b), z+z1), (x+r1*math.cos(a), y+r1*math.sin(a), z+z1)]
            if r0 < 1e-4: P = P[1:]
            elif r1 < 1e-4: P = P[:3]
            u = [(d[0]+k*max(r0, r1)*1.57/n*2, d[1]+zz/2) for k, zz in ((i, z0), (i+1, z0), (i+1, z1), (i, z1))]; u = u[1:] if r0 < 1e-4 else u[:3] if r1 < 1e-4 else u; p.face(P, u, mat)
def viga(a, b, l, h, mat=None):
    """Barra de madeira de a até b (centro), largura l e altura h."""
    a, b = Vector(a), Vector(b); w = (b-a).normalized(); s = w.cross(Vector((0, 0, 1))); s = (s if s.length > .01 else Vector((1, 0, 0))).normalized(); c = s.cross(w).normalized(); d = (r.random(), r.random()); L = (b-a).length; mat = mat or MADEIRA
    q = [(-l/2, -h/2), (l/2, -h/2), (l/2, h/2), (-l/2, h/2)]; A = [a+s*i+c*j for i, j in q]; B = [b+s*i+c*j for i, j in q]
    for i in range(4): k = (i+1) % 4; p.face([A[i], A[k], B[k], B[i]][::-1], [(d[0], d[1]+i*.1), (d[0], d[1]+i*.1+.1), (d[0]+L/2, d[1]+i*.1+.1), (d[0]+L/2, d[1]+i*.1)], mat)
    for F in (A, B[::-1]): p.face(F, [(d[0], d[1]), (d[0]+.1, d[1]), (d[0]+.1, d[1]+.1), (d[0], d[1]+.1)], mat)
def pedra(x, y, z0, z1, comp, prof, giro, ch=.05):
    """Pedra bruta de muro seco: caixa torta de quinas gastas, virada na direção do muro."""
    c, s = math.cos(giro), math.sin(giro); d = (r.random(), r.random()); j = lambda k: r.uniform(-k, k); q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; k0 = [(j(.045), j(.045)) for _ in q]
    an = []
    for f, zz in ((ch, z0), (0, z0+ch), (0, z1-ch), (ch*1.3, z1)):
        an.append([(x+c*(u*(comp/2-f)+a)-s*(v*(prof/2-f)+b), y+s*(u*(comp/2-f)+a)+c*(v*(prof/2-f)+b), zz+(j(.022) if zz > z0+ch else 0)) for (u, v), (a, b) in zip(q, k0)])
    for P, T in zip(an, an[1:]): [p.plano([P[i], P[(i+1) % 4], T[(i+1) % 4], T[i]], ROCHA if r.random() < 0 else PB, 1.6, d) for i in range(4)]
    p.plano(an[-1], PB, 1.6, d)
rng = np.random.default_rng(79)
t = mist(base('A3947A'), cor('BBAB8E'), deg(onda(40), -1, 1.4)); t = mist(t, cor('83745D'), .55*deg(onda(20), .7, 2)); t = mist(t, cor('8A8A5C'), .35*deg(onda(24), 1.2, 2.2)); PB = material('Pedra bruta', t*(1+.045*onda(4)+.03*onda(1.5))[..., None])

def telhado(XB, ZB, ZC, Y0, Y1, nr, nf):
    """Duas águas com a cumeeira ao longo de Y: forro de tábuas, telhas chatas, telhas curvas e cumeeira."""
    for s in (-1, 1):
        A, B, C, D = (0, Y0, ZC-.03), (s*XB, Y0, ZB-.03), (s*XB, Y1, ZB-.03), (0, Y1, ZC-.03); P = [A, B, C, D] if s > 0 else [A, D, C, B]
        p.plano([Vector(q)+Vector((0, 0, .012)) for q in P], TELHA, 9, (.05, 0)); p.plano([Vector(q)-Vector((0, 0, .02)) for q in P][::-1], MADEIRA)
        L = math.hypot(XB, ZC-ZB); e = Vector((s*XB/L, 0, -(ZC-ZB)/L)); n = Vector((s*(ZC-ZB)/L, 0, XB/L)); larg = (Y1-Y0)/nr
        def tom(): u = r.randrange(4)*.25+r.uniform(.03, .2); return lambda a, b: (u+a*.02, b)
        for j in range(nr):
            y0 = Y0+j*larg
            for k in range(nf):                                                                     # telhas chatas, cada fiada um pouco por cima da de baixo
                u0, u1 = L*k/nf, L*(k+1)/nf+.05; g = tom(); v = r.random(); a, b = Vector((0, y0+.008, ZC))+e*u0+n*.012, Vector((0, y0+.008, ZC))+e*u1+n*(.052+r.uniform(-.006, .006)); w = Vector((0, larg-.016, 0)); q = [a, b, b+w, a+w]; p.face(q if s > 0 else q[::-1], [g(0, v), g(0, v+.2), g(1, v+.2), g(1, v)], TELHA)
                q = [b, b-n*.045, b-n*.045+w, b+w]; p.face(q if s > 0 else q[::-1], [g(0, v), g(0, v+.02), g(1, v+.02), g(1, v)], TELHA)
        for j in range(nr+1):
            yc = min(max(Y0+j*larg, Y0+.06), Y1-.06)
            for k in range(nf):                                                                     # telhas curvas que cobrem as juntas
                u0, u1 = L*k/nf, L*(k+1)/nf+.06; g = tom(); v = r.random(); R0, R1 = .062, .078+r.uniform(-.004, .004); h0, h1 = .02, .05; N = 5
                P = lambda u, R, h, i: Vector((0, yc, ZC))+e*u+n*(h+R*math.sin(math.pi*i/N))+Vector((0, R*math.cos(math.pi*i/N), 0))
                for i in range(N): q = [P(u0, R0, h0, i), P(u0, R0, h0, i+1), P(u1, R1, h1, i+1), P(u1, R1, h1, i)]; p.face(q if s > 0 else q[::-1], [g(i/N, v), g((i+1)/N, v), g((i+1)/N, v+.2), g(i/N, v+.2)], TELHA)
                q = [P(u1, R1, h1, i) for i in range(N+1)]; p.face(q if s > 0 else q[::-1], [g(i/N, v+.1*math.sin(i)) for i in range(N+1)], TELHA)
    k = Y0-.04
    while k < Y1:                                                                                   # cumeeira
        k1 = min(k+.42, Y1+.04); u = r.randrange(4)*.25+.05; N = 6
        P = lambda y, R, i: (R*math.cos(math.pi*i/N), y, ZC+.0+R*.85*math.sin(math.pi*i/N))
        for i in range(N): p.face([P(k, .135, i), P(k1, .12, i), P(k1, .12, i+1), P(k, .135, i+1)][::-1], [(u+i*.02, 0), (u+i*.02, .2), (u+i*.02+.02, .2), (u+i*.02+.02, 0)], TELHA)
        p.face([P(k, .135, i) for i in range(N+1)], [(u+.01*i, .3) for i in range(N+1)], TELHA); k += .38

# ================= C05: Afrodite Pândemos e Peitó (a frente olha para o sul, -Y) =================
p, r = Peca(), Random(505); F = .42
p.bloco(-1.96, 1.96, -.95, 1.46, -.4, F-.03, r, mat=JUNTA)
for i, (z0, z1) in enumerate(((-.4, .14), (.14, .28), (.28, F))):                                 # três degraus só na frente; dos lados, base lisa em fiadas
    y = -1.56+i*.28; fiada(-2, 2, y, y+.40, z0, z1, 1 if i % 2 else .7, .7, 1.1, emx=True)
    for s in (-1, 1): a, b = sorted((s*2, s*1.66)); fiada(a, b, y+.41, 1.5, z0, z1, .6 if i % 2 else 1, .6, .95)
fiada(-1.65, 1.65, 1.2, 1.5, -.4, F, 1, .7, 1, emx=True)
for j in range(3):                                                                              # piso de dentro
    for i in range(4): x0 = -1.64+i*.82; p.bloco(x0+.008, x0+.812, -.58+j*.55, -.04+j*.55, F-.05, F+.012, r, .01)
H, FI = 2.75, (F, .86, 1.24, 1.62, 2.0, 2.38, 2.75)
p.bloco(-1.56, 1.56, 1.06, 1.34, F, H-.01, r, mat=JUNTA)
for s in (-1, 1): a, b = sorted((s*1.62, s*1.36)); p.bloco(a, b, -.02, 1.1, F, H-.01, r, mat=JUNTA)
for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
    fiada(-1.66, 1.66, 1.03, 1.38, z0, z1, 1 if i % 2 else .55, .55, .95, emx=True, irr=.004)
    for s in (-1, 1): a, b = sorted((s*1.66, s*1.32)); fiada(a, b, -.06, 1.02, z0, z1, 1 if i % 2 else .6, .45, .8, irr=.004)
for s in (-1, 1):                                                                               # colunas dóricas grossas, com base de laje
    x, y = s*1.45, -.70; p.bloco(x-.34, x+.34, y-.27, y+.3, F, F+.07, r, .015); n = 18
    for k in range(4): z0, z1 = .07+k*.505, .07+(k+1)*.505; R = lambda z: .255-.045*z/2.1; torno(x, y, F, [(R(z0)-.006, z0), (R(z0), z0+.012), (R(z1), z1-.012), (R(z1)-.006, z1)], PEDRA, n)
    torno(x, y, F, [(.21, 2.09), (.225, 2.10), (.225, 2.12), (.33, 2.2), (.33, 2.215), (0, 2.215)], PEDRA, n); p.bloco(x-.35, x+.35, y-.35, y+.35, F+2.205, F+2.33, r, .012)
# madeiramento à vista
for s in (-1, 1): viga((s*1.49, -1.02, H+.11), (s*1.49, 1.42, H+.11), .24, .22)
viga((-1.9, -.70, H+.33), (1.9, -.70, H+.33), .26, .22); viga((-1.9, 1.2, H+.33), (1.9, 1.2, H+.33), .2, .22)
XB, ZB, ZC = 2.24, 2.98, 3.93; zt = lambda x: ZC-(ZC-ZB)*abs(x)/XB                               # linha de cima do telhado
for y in (-.72, 1.2):                                                                           # empenas claras, recuadas, com pernas e pendural
    q = [(-1.72, y, H+.42), (1.72, y, H+.42), (0, y, ZC-.1)]; p.plano(q, PEDRA); p.plano([(a, b+.04, c) for a, b, c in q][::-1], PEDRA)
for y in (-.79, .28, 1.2):
    for s in (-1, 1): viga((s*2.1, y, zt(2.1)-.11), (0, y, ZC-.1), .13, .13)
viga((0, -.79, H+.42), (0, -.79, ZC-.12), .12, .12)
for s in (-1, 1): viga((s*.95, -.79, H+.42), (s*.42, -.79, zt(.42)-.2), .09, .09)
viga((0, -1.1, ZC-.1), (0, 1.55, ZC-.1), .13, .13)
for k in range(8):
    y = -1.05+k*.36
    for s in (-1, 1): viga((s*(XB-.02), y, zt(XB)-.045), (s*1.5, y, zt(1.5)-.045), .07, .07)        # pontas dos caibros no beiral
base_ = p
# telhado em peça separada (o jogo a usa para a câmera não atravessar)
p = Peca(); r = Random(506); Y0, Y1 = -1.16, 1.62
telhado(XB, ZB, ZC, Y0, Y1, 10, 6)
p.objeto('Pandemos telhado'); p = base_; r = Random(507)
# pedestais das duas deusas e a tigela de oferenda entre eles
for s in (-1, 1): x, y = s*.62, .62; p.bloco(x-.36, x+.36, y-.32, y+.32, F, F+.12, r, .02); p.bloco(x-.29, x+.29, y-.26, y+.26, F+.12, F+.44, r, .012); p.bloco(x-.34, x+.34, y-.3, y+.3, F+.44, F+.54, r, .02)
torno(0, .35, F+.01, [(.07, 0), (.075, .02), (.17, .075), (.18, .09), (.165, .09), (.05, .035), (0, .03)], BARRO, 16)
# altar em frente, a 3 u do centro
y = -3.0; p.bloco(-.78, .78, y-.6, y+.6, -.3, .12, r, .03); p.bloco(-.6, .6, y-.44, y+.44, .12, .24, r, .025)
for i, (z0, z1) in enumerate(((.24, .48), (.48, .72))): fiada(-.52, .52, y-.37, y+.37, z0, z1, 1 if i else .6, .4, .7, emx=True, irr=.004)
p.bloco(-.62, .62, y-.46, y+.46, .72, .86, r, .025)
# pátio de lajes irregulares, mais solto nas beiras
malha(-2.35, 2.35, -4.25, -1.6, 6, 4); malha(-1.7, 1.9, -5.0, -4.25, 4, 1, .25); malha(-3.2, -2.35, -3.7, -1.5, 1, 3, .2); malha(2.35, 3.3, -4.0, -1.7, 1, 3, .2)
# muretas de pedra seca que seguram a encosta dos dois lados, com verde por trás
def mureta(L, h, seed):
    global r
    r0, r = r, Random(seed)
    for (x0, y0), (x1, y1) in zip(L, L[1:]):
        C = math.hypot(x1-x0, y1-y0); gi = math.atan2(y1-y0, x1-x0); z = -.35; k = 0
        while z < h-.05:
            z1 = z+(.45 if k == 0 else r.uniform(.17, .24)); u = -r.uniform(0, .25)
            while u < C-.05: w = r.uniform(.34, .7); m = u+w/2; pedra(x0+(x1-x0)*m/C, y0+(y1-y0)*m/C, z, z1+r.uniform(-.02, .03), w-.015, .42-.03*k, gi); u += w
            z = z1; k += 1
    r = r0
mureta([(-2.35, -.35), (-3.5, -.15), (-4.3, .75)], .46, 1); mureta([(2.35, -.35), (3.6, -.2), (4.5, .5)], .62, 2)
for i, a in enumerate(((-3.0, 1.25, .1, .7, .6, .7), (-2.55, 2.2, .3, .8, .6, .9), (3.1, 1.3, .3, .8, .65, .75), (-4.7, 1.3, .0, .5, .45, .5), (-4.5, -1.5, .0, .28, .24, .2), (4.5, -1.6, .0, .3, .25, .22))): rocha(*a, 300+i)
for a in ((-3.3, .5, .15, .62, 34, (0, -.2)), (-2.7, .55, .15, .5, 24, (0, -.2)), (-4.0, 1.5, .1, .6, 28, (0, 0)), (3.0, .45, .3, .6, 32, (0, -.2)), (3.9, .8, .4, .66, 34, (0, -.2)), (-3.4, -.62, 0, .36, 16, (0, -.3)), (3.3, -.65, 0, .38, 16, (0, -.3)), (-3.45, -3.2, 0, .3, 13, (0, 0)), (3.5, -3.3, 0, .32, 14, (0, 0)), (1.55, -5.05, 0, .26, 11, (0, 0)), (-2.6, -4.4, 0, .3, 13, (0, 0)), (-1.0, -5.1, 0, .22, 10, (0, 0))): folhas(*a)
# dois vasos grandes de barro com loendros em flor
for s in (-1, 1):
    x, y = s*2.42, -1.05; torno(x, y, 0, [(.17, 0), (.18, .04), (.29, .3), (.33, .5), (.30, .62), (.30, .66), (.36, .69), (.36, .75), (.29, .75), (.27, .66), (0, .64)], BARRO, 18)
    folhas(x, y, .66, .66, 58, tons=(0, 1, 1), fino=.13); flores(x, y, .72, .58, 34, (0, 0, 1), .075)
p.objeto('Pandemos')

# ================= C07: recinto oval da Ninfa =================
p, r = Peca(), Random(707); RX, RY = 4.6, 3.5
# chão de terra batida, de beira irregular, com cascalho e lajes na entrada
N = 44; B = [(math.cos(6.2832*i/N)*(RX-.05), math.sin(6.2832*i/N)*(RY-.05)) for i in range(N)]
p.plano([(x, y, .022) for x, y in B], TERRA, 3)
E_ = [(-1.3, -3.1), (1.3, -3.1), (1.55, -3.8), (1.1, -4.6), (.2, -4.95), (-.9, -4.7), (-1.6, -3.9)]; p.plano([(x, y, .018) for x, y in E_], TERRA, 3)
for x, y, w, d, g in ((-.42, -3.3, .8, .6, .1), (.45, -3.42, .72, .62, -.15), (.02, -4.02, .85, .55, .05), (.75, -4.15, .5, .5, .4), (-.75, -4.1, .55, .5, -.3), (.1, -2.65, .8, .5, .2), (-.6, -2.55, .5, .42, -.2)):
    c, s = math.cos(g), math.sin(g); q = [(math.cos(a)*w*.5*r.uniform(.85, 1.1), math.sin(a)*d*.5*r.uniform(.85, 1.15)) for a in [i*1.0472+.4 for i in range(6)]]; laje([(x+c*a-s*b, y+s*a+c*b) for a, b in q], .06)
for i in range(110):                                                                            # cascalho
    a, k = r.uniform(0, 6.283), r.uniform(.25, .92); x, y = math.cos(a)*RX*k, math.sin(a)*RY*k; s = r.uniform(.02, .055)
    if abs(x) < 1 and abs(y-.5) < .8: continue
    q = [(x+math.cos(b)*s*r.uniform(.7, 1.2), y+math.sin(b)*s*r.uniform(.7, 1.2), .022) for b in (0, 1.257, 2.513, 3.77, 5.027)]; t_ = (x, y, .022+s*.7); [p.plano([q[i], q[(i+1) % 5], t_], PB, 1) for i in range(5)]
# muro de pedra seca em três fiadas, de altura irregular
VAO = .30
for k, (z0, z1, pr) in enumerate(((-.35, .24, .56), (.23, .47, .50), (.46, .72, .44))):
    a = -math.pi/2+VAO+(.0 if k != 1 else .02); fim = 1.5*math.pi-VAO
    while a < fim-.02:
        v = math.hypot(RX*math.sin(a), RY*math.cos(a)); w = r.uniform(.42, .86); da = w/v
        if fim-a-da < .22/v*2: da = fim-a; w = da*v
        m = a+da/2; tx, ty = -RX*math.sin(m), RY*math.cos(m); topo = z1+(r.uniform(-.09, .07) if k == 2 else r.uniform(-.015, .02))
        pedra(RX*math.cos(m)+r.uniform(-.02, .02), RY*math.sin(m)+r.uniform(-.02, .02), z0, topo, w*1.03, pr+r.uniform(-.03, .05), math.atan2(ty, tx)); a += da
for s in (-1, 1): pedra(s*1.45, -3.36, -.3, .5, .55, .6, .25*s); pedra(s*1.46, -3.36, .48, .84, .5, .54, .1*s)   # pedras maiores fecham as pontas
for x, y, w, h in ((-5.35, -1.2, .4, .2), (5.3, .9, .45, .22), (-2.6, -3.75, .34, .16), (3.0, -3.55, .42, .2), (4.9, -1.9, .3, .14)): pedra(x, y, -.2, h, w, w*.8, r.uniform(0, 3), .06)
# banco de pedra ao norte (4 x .45), com nicho raso entre os apoios
y = 2.55
for x in (-1.72, -.58, .58, 1.72): pedra(x, y, -.2, .33, .42, .44, 0, .03)
p.plano([(-1.9, y+.12, .02), (1.9, y+.12, .02), (1.9, y+.12, .34), (-1.9, y+.12, .34)], JUNTA)
fiada(-2.0, 2.0, y-.27, y+.27, .33, .46, 1, .85, 1.25, emx=True, irr=.012)
# altar de blocos rústicos, 1,15 x ,90 x ,70, com marca de queima em cima
y = .5
fiada(-.62, .62, y-.5, y+.5, -.2, .13, .7, .45, .8, emx=True, irr=.012)
for i, (z0, z1) in enumerate(((.13, .34), (.34, .56))): fiada(-.52, .52, y-.40, y+.40, z0, z1, 1 if i else .55, .32, .6, emx=True, irr=.01)
p.bloco(-.59, .59, y-.46, y+.46, .56, .70, r, .03, irr=.01)
rng = np.random.default_rng(80); CARVAO = material('Carvao', mist(base('3B332C'), cor('6B6258'), deg(onda(6), .3, 1.8))*(1+.08*onda(2))[..., None])
q = [(math.cos(i*.5236)*.4*r.uniform(.75, 1.1), y+math.sin(i*.5236)*.29*r.uniform(.75, 1.1), .704) for i in range(12)]; p.plano(q, CARVAO, .8)
for i in range(16): a, k = r.uniform(0, 6.283), r.uniform(0, .24); x0, y0 = math.cos(a)*k*1.2, y+math.sin(a)*k*.85; g = r.uniform(0, 3.1); viga((x0-math.cos(g)*.06, y0-math.sin(g)*.06, .72), (x0+math.cos(g)*.06, y0+math.sin(g)*.06, .725+r.uniform(0, .025)), .035, .035, CARVAO)
# estela arredondada junto da entrada, com um ramo gravado
x, y = 1.02, -2.92; w, e, zt_ = .21, .10, .88; A = [(-w, -.2), (w, -.2)]+[(w*math.cos(a), zt_+w*math.sin(a)) for a in [math.pi*i/10 for i in range(11)]]
pf, pt = [(x+a, y-e, b) for a, b in A], [(x+a, y+e, b) for a, b in A]; p.plano(pf, PEDRA); p.plano(pt[::-1], PEDRA); n = len(A)
for i in range(n): p.plano([pf[(i+1) % n], pf[i], pt[i], pt[(i+1) % n]], PEDRA)
def risco(a, b, l=.012): a, b = Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1])); s = (b-a).cross(Vector((0, 1, 0))).normalized()*l; o = Vector((x, y-e-.004, 0)); P = [o+a-s, o+a+s, o+b+s*.4, o+b-s*.4]; m = (P[1]-P[0]).cross(P[2]-P[0]); p.plano(P if m.y < 0 else P[::-1], JUNTA)
risco((0, .3), (0, .96))
for i in range(5):
    z = .42+i*.11
    for s in (-1, 1): risco((0, z), (s*(.115-.012*i), z+.095), .02)
pedra(x, y, -.2, .1, .62, .42, 0, .04)
# ervas, lavanda e moitas ao pé do muro
for a, k, R, m in ((.5, .86, .34, 14), (1.05, .88, .3, 12), (2.15, .87, .36, 15), (2.75, .85, .34, 14), (3.5, .86, .4, 16), (4.05, .86, .3, 12), (5.6, .86, .36, 14), (.1, 1.12, .42, 18), (.85, 1.14, .46, 20), (1.9, 1.15, .5, 22), (2.5, 1.13, .46, 20), (3.3, 1.13, .4, 16), (4.0, 1.14, .42, 17), (5.3, 1.15, .38, 15), (5.95, 1.13, .4, 16)): folhas(math.cos(a)*RX*k, math.sin(a)*RY*k, 0, R, m)
for a, k, R, m in ((.75, .84, .5, 18), (2.45, .84, .46, 16), (3.75, .85, .44, 15), (5.75, 1.15, .5, 18), (.35, 1.14, .52, 18), (3.0, 1.15, .5, 18), (4.35, 1.16, .42, 14)): lavanda(math.cos(a)*RX*k, math.sin(a)*RY*k, 0, R, m)
p.objeto('Ninfa')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'santuarios.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
