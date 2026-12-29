"""Odeão de Péricles, reduzido (prancha "Odeão de Péricles — arquitetura e música"; D-180). Usa os materiais e as peças de gerar_santuarios.py.
X = leste, Y = norte, Z para cima; origem no centro da sala (113; 122 no jogo), no chão. A frente, com o pórtico, é o oeste (-X).
'Odeao' é o prédio; 'Odeao dentro' é o que só se vê de perto: colunas, madeiramento, piso e bancos.
  blender.exe -b --factory-startup --python fonte/gerar_odeao.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); _s = (AQUI.parent/'gerar_santuarios.py').read_text(encoding='utf-8'); exec(compile(_s.split('# ================= C05')[0], str(AQUI), 'exec'))
rng = np.random.default_rng(93); t = mist(base('DCC9A4'), cor('EBDDBF'), deg(onda(46), -1, 1.4)); t = mist(t, cor('C7AF85'), .5*deg(onda(28), .8, 2)); t = mist(t, cor('A8926C'), .4*deg(onda(4), 1.8, 2.7))
PEDRA = material('Calcario dourado', t*(1+.03*onda(5)+.02*onda(1.5))[..., None])
M, F, H = 7.0, .72, 5.2; T_ = F+H; ZA = T_+4.6; BE = 7.55                                     # meia largura, piso, altura das paredes, alto do telhado, beiral
def por(i0, x, y, ang):
    c, s = math.cos(ang), math.sin(ang); p.v[i0:] = [(x+c*a-s*b, y+s*a+c*b, z) for a, b, z in p.v[i0:]]
def pedra_face(x0, x1, z0, z1, y, s, ch=.02):                                                  # bloco à vista: só a face e as quinas gastas; s = lado para onde olha
    d = (r.random(), r.random()); a = r.uniform(-.008, .01); q = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]; k = [(x0+ch, y+s*(ch+a), z0+ch), (x1-ch, y+s*(ch+a), z0+ch), (x1-ch, y+s*(ch+a), z1-ch), (x0+ch, y+s*(ch+a), z1-ch)]
    V = lambda P: P if s < 0 else P[::-1]; p.plano(V(k), PEDRA, 2, d); [p.plano(V([q[i], q[(i+1) % 4], k[(i+1) % 4], k[i]]), PEDRA, 2, d) for i in range(4)]
def caixa(x0, x1, y0, y1, z0, z1, mat): p.bloco(x0, x1, y0, y1, z0, z1, r, .002, mat)
FI = (0, .6, 1.2, 1.8, 2.4, 3.0, 3.5, 3.95, 4.55, H)
def parede(L, furos=(), porta=None, dentro=True):
    """Parede reta de 0 a L em X, 0,5 de espessura (fora = -Y); furos: centros das janelinhas; porta: (início, fim), de 3 de altura."""
    for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
        cortes = [(c-.17, c+.17) for c in furos] if i == 6 else [porta] if porta and i < 5 else []; u = 0; TR = []
        for a, b in cortes: TR.append((u, a)); u = b
        TR.append((u, L))
        for a, b in TR:
            caixa(a+.004, b-.004, -.23, .23, F+z0, F+z1, JUNTA); x = a; k = 0
            while x < b-.02:
                w = r.uniform(.85, 1.45)*(.6 if k == 0 and i % 2 else 1); w = b-x if b-x-w < .45 else w; pedra_face(x+.006, x+w-.006, F+z0+.006, F+z1-.006, -.23, -1); dentro and pedra_face(x+.006, x+w-.006, F+z0+.006, F+z1-.006, .23, 1); x += w; k += 1
        for a, b in (cortes if i == 6 else ()):                                                 # moldura de dentro do vão
            for w in (a, b): p.bloco(w-.03, w+.03, -.245, .245, F+z0, F+z1, r, .008)
# ================= prédio =================
p, r = Peca(), Random(901); JN = [1.6+i*1.8 for i in range(7)]
i0 = len(p.v); parede(14, JN); por(i0, -7, -6.77, 0)                                            # sul
i0 = len(p.v); parede(14, JN); por(i0, 7, 6.77, math.pi)                                        # norte
i0 = len(p.v); parede(13.08, [q-.46 for q in JN]); por(i0, 6.77, -6.54, math.pi/2)               # leste
i0 = len(p.v); parede(13.08, (), (5.04, 8.04)); por(i0, -6.77, 6.54, -math.pi/2)                 # oeste, com a porta
for q in (-1, 1):                                                                              # quinas: blocos alternados que fecham as pontas das paredes
    for s in (-1, 1):
        for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
            l, c = (.95, .56) if i % 2 else (.56, .95); x0, x1 = sorted((q*7.025, q*(7.0-l))); y0, y1 = sorted((s*7.025, s*(7.0-.52))); p.bloco(x0, x1, y0, y1, F+z0+.006, F+z1-.006, r, .02)
            x0, x1 = sorted((q*7.02, q*(7.0-.52))); y0, y1 = sorted((s*7.0, s*(7.0-c))); p.bloco(x0, x1, y0, y1, F+z0+.008, F+z1-.008, r, .02)
for s in (-1, 1): p.bloco(-7.14, -6.46, s*1.5-.13, s*1.5+.13, F, F+3.0, r, .02)                 # moldura da porta
p.bloco(-7.18, -6.46, -1.85, 1.85, F+3.0, F+3.32, r, .025); p.bloco(-7.26, -6.9, -1.98, 1.98, F+3.32, F+3.42, r, .02)
for s in (-1, 1):                                                                              # folhas de madeira abertas para dentro, encostadas na parede
    for k in range(7): viga((-6.44, s*(1.66+k*.2), F+.03), (-6.44, s*(1.66+k*.2), F+2.95), .05 if False else .19, .06)
    for z in (.35, 1.5, 2.6): caixa(-6.41, -6.36, min(s*1.58, s*2.96), max(s*1.58, s*2.96), F+z, F+z+.16, MADEIRA)
# embasamento: duas fiadas salientes nos três lados
for i, (z0, z1, k) in enumerate(((-.3, .36, .30), (.36, F, .15))):
    for s in (-1, 1): a, b = sorted((s*(M+k), s*(M-.3))); fiada(-M-.1, M+k, a, b, z0, z1, 1 if i else .6, .9, 1.5, emx=True)
    fiada(M-.3, M+k, -M+.3, M-.3, z0, z1, 1 if i else .6, .9, 1.5)
# cornija lisa sob o beiral
for s in (-1, 1): a, b = sorted((s*(M+.16), s*(M-.42))); fiada(-M-.16, M+.16, a, b, T_-.02, T_+.14, .8, 1.2, 1.8, emx=True); a, b = sorted((s*(M+.16), s*(M-.42))); fiada(a, b, -M+.43, M-.43, T_-.02, T_+.14, .8, 1.2, 1.8)
# ---- pórtico: quatro degraus, piso, seis colunas dóricas, friso e cornija
XC, YP = -9.0, 6.15
p.bloco(-9.55, -7.02, -YP+.05, YP-.05, -.3, F-.03, r, mat=JUNTA)
for i in range(4):
    x1 = -9.62-.30*(2-i) if i < 3 else -9.62+.30; x0 = -9.62-.30*(3-i); z1 = .18*(i+1); y = YP+.3*(3-i)*.0
    fiada(x0, x0+.62, -YP, YP, -.3 if i == 0 else z1-.2, z1, 1 if i % 2 else .7, 1.0, 1.6)
for s in (-1, 1): a, b = sorted((s*YP, s*(YP-.4))); [fiada(-9.0, -7.02, a, b, z0, z1, .8, .7, 1.1, emx=True) for z0, z1 in ((-.3, .36), (.36, F))]
for i in range(2):
    for j in range(10): p.bloco(-9.0+i*.99+.006, -9.0+(i+1)*.99-.006, -5.75+j*1.15+.006, -5.75+(j+1)*1.15-.006, F-.06, F+.006, r, .01)
def canelada(x, y, z, h, r0, r1, n=16, lisa=False):
    """Coluna dórica com caneluras: n sulcos, capitel de almofada e ábaco."""
    N = n*2; d = (r.random(), r.random()); c = h-.30; L = [(z, r0), (z+c*.4, r0-(r0-r1)*.32), (z+c, r1)]; pt = lambda k, zz, R: (x+R*(1 if k % 2 else .925)*math.cos(6.28319*k/N), y+R*(1 if k % 2 else .925)*math.sin(6.28319*k/N), zz)
    for (z0, a), (z1, b) in zip(L, L[1:]):
        for k in range(N): p.face([pt(k, z0, a), pt(k+1, z0, a), pt(k+1, z1, b), pt(k, z1, b)], [(d[0]+k*a*3.14/n/2, d[1]+z0/2), (d[0]+(k+1)*a*3.14/n/2, d[1]+z0/2), (d[0]+(k+1)*a*3.14/n/2, d[1]+z1/2), (d[0]+k*a*3.14/n/2, d[1]+z1/2)], PEDRA)
    k = r1; torno(x, y, z+c, [(k, 0), (k*1.06, .01), (k*1.06, .035), (k*1.52, .13), (k*1.54, .155), (0, .156)], PEDRA, 20); p.bloco(x-k*1.62, x+k*1.62, y-k*1.62, y+k*1.62, z+c+.15, z+h, r, .015)
HC = 3.35; TC = F+HC
for i in range(6): canelada(XC, -5.5+2.2*i, F, HC, .36, .285)
for s in (-1, 1): p.bloco(-7.3, -7.0, s*5.5-.3, s*5.5+.3, F, TC, r, .02)                          # antas na parede
def faixa(d, z0, z1, lmin=1.4, lmax=2.2):
    fiada(XC-.32-d, XC+.32, -5.82-d, 5.82+d, z0, z1, 1, lmin, lmax)
    for s in (-1, 1): a, b = sorted((s*(5.82+d), s*5.2)); fiada(XC+.33, -7.0, a, b, z0, z1, 1, .9, 1.4, emx=True)
faixa(0, TC, TC+.34); faixa(.04, TC+.34, TC+.39); faixa(-.02, TC+.39, TC+.72); faixa(.22, TC+.72, TC+.84)
for i in range(11): y = -5.5+1.1*i; [p.bloco(XC-.36, XC-.29, y+q-.045, y+q+.045, TC+.40, TC+.715, r, .01) for q in (-.11, 0, .11)]; p.bloco(XC-.36, XC-.31, y-.16, y+.16, TC+.30, TC+.335, r, .006)
for s in (-1, 1):
    for x in (-8.2, -7.4): a, b = sorted((s*5.8, s*5.86)); [p.bloco(x+q-.045, x+q+.045, a, b, TC+.40, TC+.715, r, .01) for q in (-.11, 0, .11)]
caixa(XC+.3, -7.0, -5.3, 5.3, TC+.34, TC+.42, MADEIRA)                                          # forro do pórtico, com barrotes
for i in range(12): y = -4.95+.9*i; viga((XC+.3, y, TC+.27), (-7.0, y, TC+.27), .14, .16)
# ---- telhados: panos de telha com recorte nas quinas
def pano(O, ux, up, W, S, iL, iR, passo=.42, fiad=.66):
    """Água de telhado: O = canto esquerdo do beiral, ux ao longo dele, up para cima; W largura, S comprimento da água, iL e iR = quanto cada lado entra até o alto."""
    O, ux, up = Vector(O), Vector(ux).normalized(), Vector(up).normalized(); n = ux.cross(up).normalized(); P = lambda u, v, h=0: O+ux*u+up*v+n*h
    alt = lambda u: S*max(0, min(1, u/iL if iL > .01 else 1, (W-u)/iR if iR > .01 else 1))
    q = [P(0, 0), P(W, 0), P(W-iR, S)]+([P(iL, S)] if W-iR-iL > .02 else []); p.plano(q, TELHA, 9, (.05, 0)); p.plano([a-n*.05 for a in q][::-1], MADEIRA, 2)
    N = round(W/passo); e = W/N; tom = lambda: (r.randrange(4)*.25+r.uniform(.03, .19), r.random())
    for j in range(N):                                                                          # telhas chatas
        a, b = j*e, (j+1)*e; L0, L1 = alt(a), alt(b); v = 0
        while v < max(L0, L1)-.02:
            c0, d0 = min(v, L0), min(v, L1); c1, d1 = min(v+fiad+.04, L0), min(v+fiad+.04, L1); u, w = tom(); f = [P(a, c0, .055), P(b, d0, .055), P(b, d1, .015), P(a, c1, .015)]
            if (f[0]-f[3]).length+(f[1]-f[2]).length > .05:
                f = [x for i, x in enumerate(f) if (x-f[i-1]).length > .01]
                if len(f) > 2: p.face(f, [(u+.02*(i % 2), w+.1*(i > 1)) for i in range(len(f))], TELHA)
                if c0 == v and d0 == v: p.face([P(a, v, 0), P(b, v, 0), P(b, v, .055), P(a, v, .055)], [(u, w)]*4, TELHA)
            v += fiad
    for j in range(N+1):                                                                        # telhas curvas
        a = min(max(j*e, .05), W-.05); L = alt(a)-.05; v = 0
        while v < L-.08:
            v1 = min(v+fiad+.05, L); u, w = tom(); R0, R1 = .088, .07; K = 4; A = [P(a+R0*math.cos(math.pi*k/K), v, .05+R0*math.sin(math.pi*k/K)) for k in range(K+1)]; B = [P(a+R1*math.cos(math.pi*k/K), v1, .02+R1*math.sin(math.pi*k/K)) for k in range(K+1)]
            for k in range(K): p.face([A[k], B[k], B[k+1], A[k+1]], [(u+.008*k, w), (u+.008*k, w+.2), (u+.008*k+.008, w+.2), (u+.008*k+.008, w)], TELHA)
            if v < .01 or j % 3 == 0: p.face(A, [(u, w)]*(K+1), TELHA)
            v += fiad
def espigao(a, b, R=.15):                                                                      # telhas grandes que cobrem as quinas
    a, b = Vector(a), Vector(b); w = (b-a).normalized(); s = w.cross(Vector((0, 0, 1))).normalized(); c = s.cross(w); L = (b-a).length; v = 0; K = 5
    while v < L-.05:
        v1 = min(v+.52, L); u, z = r.randrange(4)*.25+r.uniform(.03, .19), r.random(); A = [a+w*v+s*R*math.cos(math.pi*k/K)+c*(R*math.sin(math.pi*k/K)+.02) for k in range(K+1)]; B = [a+w*v1+s*R*.82*math.cos(math.pi*k/K)+c*R*.82*math.sin(math.pi*k/K) for k in range(K+1)]
        for k in range(K): p.face([A[k], B[k], B[k+1], A[k+1]], [(u, z), (u, z+.2), (u+.01, z+.2), (u+.01, z)], TELHA)
        p.face(A, [(u, z)]*(K+1), TELHA); v += .47
ZE = T_+.10; S = math.hypot(BE, ZA-ZE); C = [(-BE, -BE), (BE, -BE), (BE, BE), (-BE, BE)]
for i in range(4): a, b = Vector((*C[i], ZE)), Vector((*C[(i+1) % 4], ZE)); m = (a+b)/2; pano(a, b-a, Vector((0, 0, ZA))-m, 2*BE, S, BE, BE)
for q in C: espigao((*q, ZE+.03), (0, 0, ZA+.05))
torno(0, 0, ZA-.04, [(.30, 0), (.32, .06), (.2, .16), (.11, .22), (.16, .32), (.17, .42), (.09, .55), (0, .62)], BARRO, 14)
for i in range(4):                                                                             # caibros à vista no beiral
    a, b = Vector((*C[i], 0)), Vector((*C[(i+1) % 4], 0)); e = (b-a).normalized(); nn = Vector((-e.y, e.x, 0))
    for k in range(1, 25): q = a+e*(k*2*BE/25); viga(q+nn*.05+Vector((0, 0, ZE-.09)), q+nn*.75+Vector((0, 0, ZE-.09+.75*.6)), .09, .1)
XB, YB, ZP, ZQ, IN = -9.62, 6.42, TC+.88, T_-.12, 2.5                                              # pórtico: três águas encostadas na parede
sf = math.hypot(-7.0-XB, ZQ-ZP); pano((XB, YB, ZP), (0, -1, 0), (-7.0-XB, 0, ZQ-ZP), 2*YB, sf, IN, IN)
sl = math.hypot(IN, ZQ-ZP); W = -7.0-XB
pano((XB, -YB, ZP), (1, 0, 0), (0, IN, ZQ-ZP), W, sl, W, 0); pano((-7.0, YB, ZP), (-1, 0, 0), (0, -IN, ZQ-ZP), W, sl, 0, W)
for s in (-1, 1): espigao((XB, s*YB, ZP+.03), (-7.02, s*(YB-IN), ZQ+.03), .12)
# terraço com mureta ao sul, oliveiras vão por cima; pedras e moitas em volta
def pedras(L, h, seed):
    global r
    r0, r = r, Random(seed)
    for (x0, y0), (x1, y1) in zip(L, L[1:]):
        Q_ = math.hypot(x1-x0, y1-y0); gi = math.atan2(y1-y0, x1-x0); z = -.3; k = 0
        while z < h-.05:
            z1 = min(h, z+(.52 if k == 0 else .25)); u = -r.uniform(0, .3)
            while u < Q_-.05: w = r.uniform(.45, .85); m = u+w/2; pedra(x0+(x1-x0)*m/Q_, y0+(y1-y0)*m/Q_, z, z1+r.uniform(-.02, .02), w-.015, .36, gi, .035); u += w
            z = z1; k += 1
    r = r0
pedras([(-5.8, -7.5), (-5.8, -8.35), (5.8, -8.35), (5.8, -7.5)], .62, 11); p.plano([(-5.7, -8.3, .5), (5.7, -8.3, .5), (5.7, -7.2, .5), (-5.7, -7.2, .5)], TERRA, 3)
for i in range(13): x = -5.2+i*.86; folhas(x+r.uniform(-.15, .15), -7.75, .5, r.uniform(.3, .52), 17)
for i, a in enumerate(((-6.6, -8.3, 0, .45, .36, .34), (6.7, -8.0, 0, .5, .4, .4), (7.9, 6.9, 0, .5, .5, .42), (7.8, -3.2, 0, .3, .26, .2), (-9.4, 7.0, .1, .5, .45, .4), (-10.4, -7.0, 0, .3, .26, .22))): rocha(*a, 500+i)
for a in ((7.6, 5.6, 0, .4, 16), (7.6, 1.2, 0, .34, 14), (7.65, -5.5, 0, .4, 16), (-6.7, -7.6, 0, .4, 16), (-9.2, -6.7, 0, .42, 17), (-8.0, 6.7, 0, .42, 17), (-10.3, 6.7, 0, .36, 14)): folhas(*a)
p.objeto('Odeao')

# ================= por dentro =================
p, r = Peca(), Random(902); B_ = 6.52
p.plano([(-7.05, -B_, F-.02), (B_, -B_, F-.02), (B_, B_, F-.02), (-7.05, B_, F-.02)], JUNTA)
n = 11; e = 2*B_/n
for i in range(n):
    for j in range(n): d = (r.random(), r.random()); x, y = -B_+i*e, -B_+j*e; g = .012; k = .02; q = [(x+g, y+g), (x+e-g, y+g), (x+e-g, y+e-g), (x+g, y+e-g)]; m = [(x+g+k, y+g+k), (x+e-g-k, y+g+k), (x+e-g-k, y+e-g-k), (x+g+k, y+e-g-k)]; p.plano([(*a, F+.006) for a in m], PEDRA, 2, d); [p.plano([(*q[a], F-.02), (*q[(a+1) % 4], F-.02), (*m[(a+1) % 4], F+.006), (*m[a], F+.006)], PEDRA, 2, d) for a in range(4)]
p.bloco(-7.1, -6.5, -1.38, 1.38, F-.06, F+.008, r, .01)                                           # soleira
XS, YS, HI = (-5, -2.5, 0, 2.5, 5), (-4.7, -1.7, 1.7, 4.7), 4.75
for x in XS:
    for y in YS: canelada(x, y, F, HI, .27, .215, 12)
for y in YS: viga((-6.55, y, F+HI+.14), (6.55, y, F+HI+.14), .28, .28)                             # vigas mestras e travessas
for x in XS: viga((x, -6.55, F+HI+.39), (x, 6.55, F+HI+.39), .22, .22)
zt = lambda x, y: ZE+(ZA-ZE)*(1-max(abs(x), abs(y))/BE)-.17; Z0 = F+HI+.5
for x in XS:                                                                                   # pontaletes e mãos-francesas até o telhado
    for y in YS:
        z = zt(x, y)
        if z-Z0 > .35: viga((x, y, Z0-.02), (x, y, z), .15, .15)
        if z-Z0 > 1.1: [viga((x, y+s*.95, Z0), (x, y+s*.06, Z0+min(1.5, z-Z0-.2)), .1, .1) for s in (-1, 1)]
    viga((x, 0, Z0-.02), (x, 0, zt(x, 0)), .15, .15)
for k in (.2, .42, .63, .82):                                                                  # terças em quadrado e espigões
    q = BE*(1-k); z = ZE+(ZA-ZE)*k-.2; [viga((a*q, b*q, z), (c*q, d*q, z), .13, .15) for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1))]
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): viga((a*6.6, b*6.6, zt(6.6, 6.6)), (0, 0, ZA-.2), .17, .2)
for i in range(4):                                                                             # caibros
    c, s = math.cos(i*math.pi/2), math.sin(i*math.pi/2)
    for k in range(-6, 7): y = k*1.0; f = lambda x: (c*x-s*y, s*x+c*y, zt(x, y)+.06); viga(f(6.7), f(max(abs(y), .15)), .08, .1)
# bancos de madeira dos dois lados, virados para o meio da sala
for s in (-1, 1):
    for y in (2.4, 3.15, 3.9):
        for k in (0, 1): a, b = sorted((s*(y-.19+k*.195), s*(y-.19+(k+1)*.195-.01))); caixa(.25, 4.6, a, b, F+.38, F+.44, MADEIRA)
        for x in (.6, 2.42, 4.25): a, b = sorted((s*(y-.15), s*(y+.15))); caixa(x-.05, x+.05, a, b, F, F+.38, MADEIRA)
        viga((.6, s*y, F+.17), (4.25, s*y, F+.17), .05, .07)
# cadeira do citarista (klismós), de frente para a porta
x, y = 3.5, -.55
caixa(x-.24, x+.22, y-.23, y+.23, F+.42, F+.47, MADEIRA)
for a, b in ((-1, -1), (-1, 1), (1, -1), (1, 1)): viga((x+a*.2, y+b*.2, F+.43), (x+a*.29, y+b*.22, F), .045, .045)
for b in (-1, 1): viga((x+.2, y+b*.2, F+.45), (x+.33, y+b*.2, F+.95), .04, .04)
caixa(x+.30, x+.345, y-.25, y+.25, F+.82, F+1.0, MADEIRA)
p.objeto('Odeao dentro')
# ---- cítara de concerto e aulo duplo, nas mãos dos músicos (frente em -Y)
p, r = Peca(), Random(903)
caixa(-.16, .16, -.045, .045, 0, .30, MADEIRA)
for s in (-1, 1): viga((s*.13, 0, .27), (s*.20, 0, .48), .055, .06); viga((s*.20, 0, .46), (s*.15, 0, .72), .045, .05)
viga((-.25, 0, .70), (.25, 0, .70), .04, .04); caixa(-.09, .09, -.062, -.045, .06, .09, PEDRA)
for k in range(7): viga((-.075+k*.025, -.06, .08), (-.09+k*.03, -.025, .70), .006, .006, PEDRA)
p.objeto('Citara'); p = Peca(); r = Random(904)
for s in (-1, 1): viga((s*.012, 0, 0), (s*.11, -.44, -.17), .02, .02)
p.objeto('Aulo')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'odeao.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
