"""Anakeion dos Dióscuros (prancha C02) e rua dos Trípodes (prancha C06); D-179. Usa os materiais e as peças de gerar_santuarios.py.
X = leste, Y = norte, Z para cima. Origens no jogo (x; z): recinto (128,3; 110,4); templo (126,6; 110,4), feito com a frente em -Y e girado no jogo; rua (138; 118).
  blender.exe -b --factory-startup --python fonte/gerar_tripodes.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); _s = (AQUI.parent/'gerar_santuarios.py').read_text(encoding='utf-8'); exec(compile(_s.split('# ================= C05')[0], str(AQUI), 'exec'))
rng = np.random.default_rng(91)
t = mist(base('8A7A3E'), cor('A8954F'), deg(onda(26), -1, 1.5)); t = mist(t, cor('5C6A44'), .6*deg(onda(18), .5, 1.8)); BRONZE = material('Bronze', mist(t, cor('4B4224'), .5*deg(onda(7), 1.1, 2.2))*(1+.03*onda(2))[..., None])
t = mist(base('E3D6BC'), cor('EFE5CF'), deg(onda(50), -1, 1.4)); t = mist(t, cor('C5B08C'), .5*deg(onda(24), .9, 2.1)); CAL = material('Cal', mist(t, cor('A8946F'), .5*deg(onda(4), 1.9, 2.7))*(1+.02*onda(2))[..., None])
t = mist(base('3A5A92'), cor('4A6CA6'), deg(onda(36), -1, 1.4)); AZUL = material('Faixa azul', mist(t, cor('B9AD98'), .55*deg(onda(7), 1.5, 2.3))*(1+.03*onda(2))[..., None])
t = mist(base('9C958A'), cor('B3A999'), deg(onda(44), -1, 1.4)); t = mist(t, cor('808990'), .55*deg(onda(30), .4, 1.7)); CALCADA = material('Pedra da rua', mist(t, cor('756B5C'), .5*deg(onda(10), 1.2, 2.3))*(1+.035*onda(3)+.02*onda(1.5))[..., None])
t = mist(base('E2CFA2'), cor('CDB583'), deg(np.sin(xx/Q*2*math.pi*9)+.3*onda(20), .1, .9)); PANO = material('Pano', t*(1+.02*onda(2))[..., None])
def por(i0, x, y, ang):
    """Gira e leva para o lugar tudo o que entrou na peça desde o vértice i0."""
    c, s = math.cos(ang), math.sin(ang); p.v[i0:] = [(x+c*a-s*b, y+s*a+c*b, z) for a, b, z in p.v[i0:]]
def capa(x0, x1, z, meia=.33, alto=.15):
    """Telhas em cima de muro reto ao longo de X, centrado em Y = 0."""
    n = max(1, round((x1-x0)/.36)); l = (x1-x0)/n
    for i in range(n):
        a, b = x0+i*l+.004, x0+(i+1)*l-.004; u = r.randrange(4)*.25+r.uniform(.03, .18); v = r.random(); h = r.uniform(-.008, .008); U = [(u, v), (u+.03, v), (u+.03, v+.16), (u, v+.16)]
        for s in (-1, 1):
            q = [(a, 0, z+alto+h), (b, 0, z+alto+h), (b, s*meia, z+.03+h), (a, s*meia, z+.03+h)]; p.face(q if s < 0 else q[::-1], U, TELHA); q = [(a, s*meia, z+.03+h), (b, s*meia, z+.03+h), (b, s*meia, z-.02), (a, s*meia, z-.02)]; p.face(q if s < 0 else q[::-1], U, TELHA); q = [(a, 0, z-.02), (b, 0, z-.02), (b, s*meia, z-.02), (a, s*meia, z-.02)]; p.face(q[::-1] if s < 0 else q, U, TELHA)
        for w, s in ((a, -1), (b, 1)): q = [(w, -meia, z-.02), (w, meia, z-.02), (w, meia, z+.03), (w, 0, z+alto+h), (w, -meia, z+.03)]; p.face(q if s > 0 else q[::-1], [(u, v)]*5, TELHA)
        R = .052; N = 4; P = lambda w, k: (w, R*math.cos(math.pi*k/N), z+alto+h-.012+R*math.sin(math.pi*k/N)); [p.face([P(a, k), P(b, k), P(b, k+1), P(a, k+1)], [(u+.05, v)]*4, TELHA) for k in range(N)]

# ================= recinto =================
p, r = Peca(), Random(202); BX, BY, G = 5.7, 4.8, .44; HM = 1.08
N = 40; p.plano([(-BX+.2, -BY+.2, .05), (BX-.2, -BY+.2, .05), (BX-.2, BY-.2, .05), (-BX+.2, BY-.2, .05)], TERRA, 3)
def muro_(x0, y0, x1, y1):
    """Muro de blocos com capa de telhas, eixo de (x0, y0) a (x1, y1)."""
    i0 = len(p.v); C = math.hypot(x1-x0, y1-y0); p.bloco(.03, C-.03, -G/2+.05, G/2-.05, -.3, HM-.02, r, mat=JUNTA)
    for i, (z0, z1) in enumerate(((-.3, .38), (.38, .74), (.74, HM))): fiada(0, C, -G/2, G/2, z0, z1, 1 if i % 2 else .55, .6, 1.15, emx=True, irr=.008)
    capa(-.02, C+.02, HM); por(i0, x0, y0, math.atan2(y1-y0, x1-x0))
g = G/2; muro_(-BX, BY-g, BX, BY-g); muro_(-BX, -BY+g, BX, -BY+g); muro_(-BX+g, -BY+G, -BX+g, BY-G)
for s in (-1, 1):
    a, b = sorted((s*1.65, s*(BY-G))); muro_(BX-g, a, BX-g, b); y = s*1.68
    for z0, z1 in ((-.3, .5), (.5, 1.02), (1.02, 1.46)): p.bloco(BX-.5, BX+.06, y-.28, y+.28, z0+.004, z1-.004, r, .02)
    p.bloco(BX-.57, BX+.13, y-.35, y+.35, 1.46, 1.62, r, .035)
# caminho de lajes: do templo ao portão e dali até a rua
def lajes(L): [laje(q, z) for q, z in L]
malha(1.75, 5.9, -1.15, 1.15, 5, 3)
i0 = len(p.v); malha(5.9, 9.6, -1.25, 1.25, 4, 3, .06); p.v[i0:] = [(a, b, c-.035) for a, b, c in p.v[i0:]]
# pedestais dos gêmeos, com a coroa gravada, e o altar entre eles
def coroa(x, y, z, R, mat=JUNTA):                                                            # na face leste
    for k in range(18):
        a = .35+k*(6.283-.7)/17-math.pi/2+.0; c = Vector((x, y+math.cos(a+math.pi)*R, z+math.sin(a+math.pi)*-R)); a2 = math.atan2(c.z-z, c.y-y)
        for s in (-1, 1): d = Vector((0, math.cos(a2+math.pi/2+s*.6), math.sin(a2+math.pi/2+s*.6)))*.062; l = Vector((0, -d.z, d.y))*.26; P = [c, c+d*.5+l, c+d, c+d*.5-l]; m = (P[1]-P[0]).cross(P[2]-P[0]); p.plano(P if m.x > 0 else P[::-1], mat)
for s in (-1, 1):
    x, y = 3.2, s*1.95; p.bloco(x-.58, x+.58, y-.58, y+.58, 0, .2, r, .03); p.bloco(x-.42, x+.42, y-.42, y+.42, .2, .92, r, .02); p.bloco(x-.52, x+.52, y-.52, y+.52, .92, 1.06, r, .03); coroa(x+.424, y, .57, .19)
x = 3.0; p.bloco(x-.52, x+.52, -.72, .72, 0, .2, r, .03)
for i, (z0, z1) in enumerate(((.2, .5), (.5, .8))): fiada(x-.36, x+.36, -.56, .56, z0, z1, 1 if i else .6, .4, .7, irr=.004)
p.bloco(x-.45, x+.45, -.65, .65, .8, .93, r, .025); p.bloco(x-.45, x+.45, -.65, -.55, .92, .99, r, .02); p.bloco(x-.45, x+.45, .55, .65, .92, .99, r, .02)
for i, a in enumerate(((5.0, -4.0, .15, .34, .3, .28), (-5.0, -3.9, .12, .3, .28, .26), (6.35, 3.6, .0, .4, .45, .34), (6.5, -4.6, .0, .34, .36, .28), (6.2, -5.3, .0, .24, .2, .18), (-3.6, -5.35, .0, .42, .34, .32), (1.6, -5.3, .0, .3, .24, .2), (3.7, 5.3, .0, .4, .3, .28))): rocha(*a, 400+i)
for a in ((4.9, 3.9, .05, .42, 18), (4.2, 4.1, .05, .34, 14), (4.6, -3.7, .05, .4, 17), (-4.9, 3.9, .05, .42, 18), (-5.0, -3.3, .05, .36, 15), (2.0, 4.15, .05, .3, 12), (1.2, -4.15, .05, .32, 13), (6.15, 2.5, 0, .36, 15), (6.15, -2.7, 0, .34, 14), (6.1, 4.4, 0, .4, 16), (-1.6, -5.2, 0, .36, 15), (3.0, -5.25, 0, .4, 16), (2.2, 5.2, 0, .36, 14), (.0, 5.2, 0, .3, 12)): folhas(*a)
p.objeto('Anakeion recinto')

# ================= templo, frente em -Y =================
p, r = Peca(), Random(203); A, B, S = 2.8, 2.4, .6; FR, BL, T_ = -1.1, 2.2, S+2.75
for i, k in enumerate((.56, .28, 0)):
    z0, z1 = (-.3 if i == 0 else i*.2), (i+1)*.2; L, W = A+k, B+k
    p.bloco(-W+.05, W-.05, -L+.05, L-.05, z0, z1-.01, r, mat=JUNTA)
    for s in (-1, 1): a, b = sorted((s*L, s*(L-.36))); fiada(-W, W, a, b, z0, z1, 1 if i % 2 else .7, .75, 1.15, emx=True); a, b = sorted((s*W, s*(W-.36))); fiada(a, b, -L+.37, L-.37, z0, z1, .6 if i % 2 else 1, .75, 1.15)
for j in range(3):
    for i in range(6): p.bloco(-2.05+i*.684+.006, -2.05+(i+1)*.684-.006, -2.45+j*.45+.006, -2.45+(j+1)*.45-.006, S-.05, S+.008, r, .01)
FI = [S+k*(T_-S)/6 for k in range(7)]; E = .36; por_ = .6; HP = 2.28                                # paredes: lados, fundo e frente com a porta
for s in (-1, 1): a, b = sorted((s*(BL-.03), s*(BL-E+.03))); p.bloco(a, b, FR+.04, A-.24, S, T_-.01, r, mat=JUNTA)
p.bloco(-BL+.05, BL-.05, A-.16-E+.03, A-.23, S, T_-.01, r, mat=JUNTA)
for s in (-1, 1): a, b = sorted((s*(BL-.05), s*(por_+.03))); p.bloco(a, b, FR+.03, FR+E-.03, S, T_-.01, r, mat=JUNTA)
for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
    d = 1 if i % 2 else .55; fiada(-BL, BL, A-.2-E, A-.2, z0, z1, d, .7, 1.15, emx=True, irr=.004)
    for s in (-1, 1):
        a, b = sorted((s*BL, s*(BL-E))); fiada(a, b, FR+E, A-.21-E, z0, z1, d, .7, 1.15, irr=.004)
        a, b = sorted((s*BL, s*(por_+.14))); fiada(a, b, FR, FR+E-.01, z0, z1, d, .6, 1.0, emx=True, irr=.003)
    if z0 > S+HP: fiada(-por_-.14, por_+.14, FR, FR+E-.01, z0, z1, 1, 1.5, 2, emx=True)
for s in (-1, 1): a, b = sorted((s*por_, s*(por_+.15))); p.bloco(a, b, FR-.06, FR+.12, S, S+HP, r, .012)
p.bloco(-por_-.22, por_+.22, FR-.09, FR+.12, S+HP, S+HP+.2, r, .015)
p.bloco(-por_, por_, FR+.09, FR+.3, S, S+HP, r, mat=JUNTA)
for s in (-1, 1):                                                                             # folhas da porta: tábuas, travessas, cravos e argola
    for k in range(4): a, b = sorted((s*(.012+k*.146), s*(.012+(k+1)*.146-.008))); viga(((a+b)/2, FR+.07, S+.02), ((a+b)/2, FR+.07, S+HP-.01), .06, b-a)
    for z in (.25, 1.1, 1.95):
        a, b = sorted((s*.03, s*.57)); p.bloco(a, b, FR+.012, FR+.045, S+z, S+z+.13, r, .008, MADEIRA)
        for k in (.09, .3, .51): p.bloco(s*k-.02, s*k+.02, FR-.004, FR+.02, S+z+.045, S+z+.085, r, .008, BRONZE)
    c = Vector((s*.13, FR+.0, S+1.42)); n = 14
    for k in range(n):
        a, b = 6.2832*k/n, 6.2832*(k+1)/n; f = lambda q, R, y: c+Vector((math.cos(q)*R, y, math.sin(q)*R-.06)); p.plano([f(a, .05, 0), f(a, .078, 0), f(b, .078, 0), f(b, .05, 0)][::-1], BRONZE); p.plano([f(a, .078, 0), f(a, .078, .03), f(b, .078, .03), f(b, .078, 0)], BRONZE)
for s in (-1, 1):                                                                             # colunas dóricas grossas sobre base quadrada
    x, y = s*1.98, -2.38; p.bloco(x-.4, x+.4, y-.38, y+.4, S, S+.09, r, .02); n = 20; hh = 2.66; H1 = hh-.27
    for k in range(4): z0, z1 = .09+k*H1/4, .09+(k+1)*H1/4; R = lambda z: .3-.055*z/2.5; torno(x, y, S, [(R(z0)-.006, z0), (R(z0), z0+.012), (R(z1), z1-.012), (R(z1)-.006, z1)], PEDRA, n)
    z = .09+H1; torno(x, y, S, [(.24, z), (.262, z+.012), (.262, z+.035), (.375, z+.12), (.375, z+.14), (0, z+.14)], PEDRA, n); p.bloco(x-.4, x+.4, y-.4, y+.4, S+z+.13, T_, r, .015)
def anel(d, z0, z1, dv, mat=None):                                                            # faixa que corre os quatro lados
    for s in (-1, 1):
        a, b = sorted((s*(BL+d), s*(BL-.42))); fiada(a, b, -A+.06-d, A-.2+d, z0, z1, dv, 1.0, 1.6); y0, y1 = (-A+.06-d, -A+.5) if s < 0 else (A-.62, A-.2+d); fiada(-BL+.42, BL-.42, y0, y1, z0, z1, dv, 1.2, 1.8, emx=True)
anel(.03, T_, T_+.3, .8); anel(.07, T_+.3, T_+.345, 1); anel(.01, T_+.345, T_+.64, .7); anel(.2, T_+.64, T_+.76, .9)
def trig(x, y, ex, s):                                                                        # tríglifo com dois sulcos e as gotas embaixo
    for k in (-1, 0, 1):
        q = k*.085
        if ex: a, b = sorted((y, y+s*.045)); p.bloco(x+q-.034, x+q+.034, a, b, T_+.35, T_+.635, r, .008)
        else: a, b = sorted((x, x+s*.045)); p.bloco(a, b, y+q-.034, y+q+.034, T_+.35, T_+.635, r, .008)
for s in (-1, 1):
    y = (-A+.05) if s < 0 else (A-.19); [trig(-2.05+i*4.1/6, y, True, s) for i in range(7)]; [trig(s*(BL+.01), -2.55+i*4.95/7, False, s) for i in range(8)]
YF, XB, ZB = -A-.16, 2.72, T_+.76; ZC = ZB+1.08
for y, s in ((-A+.12, -1), (A-.3, 1)):                                                        # frontões com cornija inclinada
    q = [(-BL-.15, y, ZB), (BL+.15, y, ZB), (0, y, ZC-.13)]; p.plano(q if s < 0 else q[::-1], PEDRA)
    for l in (-1, 1): viga((l*(XB-.06), y+s*.16, ZB+.0), (0, y+s*.16, ZC-.055), .36, .13, PEDRA)
for y in (YF+.1, A-.05):                                                                      # palmetas de barro nas pontas e no alto
    for x, z, k in ((0, ZC+.08, 1), (-XB+.08, ZB+.06, .7), (XB-.08, ZB+.06, .7)):
        for f in range(-2, 3): a = f*.42; c = Vector((x, y, z)); d = Vector((math.sin(a), 0, math.cos(a)))*.27*k; l = Vector((d.z, 0, -d.x))*.17; q = [c, c+d*.6+l, c+d, c+d*.6-l]; p.plano(q, PEDRA); p.plano(q[::-1], PEDRA)
p.objeto('Anakeion templo'); base_ = p; p = Peca(); r = Random(204); telhado(XB, ZB, ZC, -A-.12, A-.06, 13, 6); p.objeto('Anakeion telhado')

# ================= rua: origem (138; 118) =================
p, r = Peca(), Random(606); K = Vector((0, -4)); D1 = Vector((10, 48))-K; D1.normalize(); D2 = Vector((-28, -30)).normalized(); LA, LB = 22.4, 25.6; CV = 3.2
def eixo(s):                                                                                  # s = 0 ao norte; a curva é arredondada
    if s < LA-CV: return K+D1*(LA-s)
    if s > LA+CV: return K+D2*(s-LA)
    t = (s-LA+CV)/(2*CV); return K+D1*CV*(1-t)**2+D2*CV*t*t
def via(s, v): a, b = eixo(s-.05), eixo(s+.05); d = (b-a).normalized(); c = eixo(s); return (c.x-d.y*v, c.y+d.x*v)       # v > 0: lado leste e sul
def rumo(s): a, b = eixo(s-.05), eixo(s+.05); return math.atan2(b.y-a.y, b.x-a.x)
FIM = LA+LB; n = 60
for i in range(n): a, b = .5+(FIM-1)*i/n, .5+(FIM-1)*(i+1)/n; q = [(*via(a, -2.0), .016), (*via(b, -2.0), .016), (*via(b, 2.0), .016), (*via(a, 2.0), .016)]; p.plano(q, JUNTA)
def pedra_rua(q, z):
    m = [sum(a[i] for a in q)/len(q) for i in (0, 1)]; d = (r.random(), r.random()); f = lambda k, h: [(m[0]+(a-m[0])*k, m[1]+(b-m[1])*k, h) for a, b in q]; A0, A2 = f(.965, .012), f(.90, z); p.plano(A2, CALCADA, 2, d); n = len(q); [p.plano([A0[i], A0[(i+1) % n], A2[(i+1) % n], A2[i]], CALCADA, 2, d) for i in range(n)]
s = 0; k = 0; onda_ = lambda v, k: .10*math.sin(v*2.6+k*2.1)+.05*math.sin(v*6+k)
while s < FIM-.3:
    w = r.uniform(.62, .95); vs = [-2.0]
    while vs[-1] < 1.99: l = r.uniform(.62, 1.15); vs.append(2.0 if 2.0-vs[-1]-l < .45 else vs[-1]+l)
    t = [r.uniform(-.1, .1) if 0 < i < len(vs)-1 else 0 for i in range(len(vs))]
    for i in range(len(vs)-1):
        ponta = min(s, FIM-s-w)
        if ponta < 1.2 and r.random() < .45: continue
        a, b, m = vs[i], vs[i+1], (vs[i]+vs[i+1])/2; q = [(s+onda_(a-t[i], k), a-t[i]), (s+w+onda_(a+t[i], k+1), a+t[i]), (s+w+onda_(m, k+1), m), (s+w+onda_(b+t[i+1], k+1), b+t[i+1]), (s+onda_(b-t[i+1], k), b-t[i+1]), (s+onda_(m, k), m)]
        pedra_rua([via(*c) for c in q], .045+r.uniform(-.006, .008))
    s += w; k += 1
for l in (-1, 1):                                                                             # guia dos dois lados, aberta diante do Anakeion
    s = .6
    while s < FIM-.8:
        w = r.uniform(.65, 1.15); m = s+w/2; z = eixo(m).y+118*0
        if not (l < 0 and 6.0 < z < 9.2) and r.random() > .05: x, y = via(m, l*2.17); pedra(x, y, -.1, .10+r.uniform(-.015, .02), w-.02, .32, rumo(m), .025)
        s += w
# pedestais nos nove lugares de sempre (os mesmos pontos de TRIPODES, em santuarios.js)
TR = [(138.3, 103.7, 1), (144.9, 105.4, 2), (143.6, 111.6, 0), (135.8, 116.9, 2), (142.6, 117.4, 1), (133.1, 121.9, 1), (129.3, 125.9, 0), (125.6, 129.9, 2), (121.6, 134, 1)]
for i, (gx, gz, tp) in enumerate(TR):
    x, y = gx-138, 118-gz; ang = rumo(min(range(0, 480), key=lambda q: (eixo(q/10)-Vector((x, y))).length)/10); i0 = len(p.v)
    if tp == 0:
        for a in (0, 1):
            for b in (0, 1): p.bloco(-.675+a*.675+.004, a*.675-.004, -.675+b*.675+.004, b*.675-.004, -.2, .30+r.uniform(-.006, .006), r, .025, irr=.008)
    elif tp == 1:
        p.bloco(-.8, .8, -.8, .8, -.2, .2, r, .03); p.bloco(-.7, .7, -.7, .7, .2, .27, r, .03); p.bloco(-.62, .62, -.62, .62, .27, 1.0, r, .02); p.bloco(-.7, .7, -.7, .7, 1.0, 1.06, r, .02); p.bloco(-.76, .76, -.76, .76, 1.06, 1.2, r, .025)
        for s in (-1, 1):                                                                      # inscrição sugerida: linhas de letras gastas nas faces da rua
            for l in range(3):
                q = -.42+r.uniform(0, .06)
                while q < .4: w = r.uniform(.025, .05); a, b = sorted((s*.62, s*.624)); p.bloco(q, q+w, a, b, .78-l*.11, .83-l*.11, r, .001, JUNTA); q += w+r.uniform(.02, .035)
    else: torno(0, 0, 0, [(.93, -.2), (.95, -.17), (.95, .17), (.92, .2), (.80, .22), (.76, .28), (.74, .30), (.74, .98), (.78, 1.02), (.86, 1.06), (.88, 1.08), (.88, 1.17), (.85, 1.2)], PEDRA, 28); p.plano([(.85*math.cos(6.28319*q/28), .85*math.sin(6.28319*q/28), 1.2) for q in range(28)], PEDRA)
    por(i0, x, y, ang)
    for j in range(2): a = ang+2.2+j*2.4+r.uniform(-.3, .3); folhas(x+math.cos(a)*1.02, y+math.sin(a)*1.02, 0, r.uniform(.24, .36), 12)
# muros caiados de quintal, com faixa azul, telhas em cima e, em dois deles, porta
def quintal(s0, s1, v, h, porta=None, dentro=1):
    a, b = Vector(via(s0, v)), Vector(via(s1, v)); C = (b-a).length; i0 = len(p.v); g = .17
    def pano(x0, x1, z0, z1, mat): p.bloco(x0, x1, -g, g, z0, z1, r, .004, mat)
    T = [(0, C)] if porta is None else [(0, porta-.5), (porta+.5, C)]
    for x0, x1 in T: pano(x0, x1, .5, h, CAL); p.bloco(x0-.004, x1+.004, -g-.012, g+.012, .08, .5, r, .004, AZUL); fiada(x0-.03, x1+.03, -g-.05, g+.05, -.2, .1, 1, .5, 1.0, emx=True, irr=.012)
    if porta is not None:
        pano(porta-.5, porta+.5, 1.98, h+.32, CAL); [pano(porta+q*.55-.09, porta+q*.55+.09, h-.01, h+.32, CAL) for q in (-1, 1)]; [p.bloco(porta+q*.46-.06, porta+q*.46+.06, -g-.03, g+.03, 0, 1.94, r, .008, MADEIRA) for q in (-1, 1)]; p.bloco(porta-.62, porta+.62, -g-.04, g+.04, 1.9, 2.04, r, .01, MADEIRA)
        for q in range(5): viga((porta-.32+q*.16, 0, .04), (porta-.32+q*.16, 0, 1.9), .08, .152)
        [p.bloco(porta-.39, porta+.39, -.065, .065, z, z+.12, r, .008, MADEIRA) for z in (.3, 1.45)]; p.bloco(porta-.55, porta+.55, -.34, .3, -.1, .1, r, .025); capa(porta-.72, porta+.72, h+.32, .36)
        capa(-.08, porta-.66, h, .32); capa(porta+.66, C+.08, h, .32)
    else: capa(-.08, C+.08, h, .32)
    por(i0, a.x, a.y, math.atan2(b.y-a.y, b.x-a.x))
quintal(2.2, 9.3, 5.15, 1.75, 5.6); quintal(11.6, 16.9, 5.15, 1.7); quintal(26.2, 32.4, -5.1, 1.75, 2.6); quintal(34.2, 39.4, -5.1, 1.65); quintal(41.0, 46.6, -5.1, 1.75)
# muretas de pedra com canteiro, do lado de fora da guia
def canteiro(s0, s1, v, larg=.8):
    i0 = len(p.v); a, b = Vector(via(s0, v)), Vector(via(s1, v)); C = (b-a).length; q = larg/2
    for i, (z0, z1) in enumerate(((-.2, .2), (.2, .40))):
        for w in (-1, 1): y0, y1 = sorted((w*q, w*(q-.18))); fiada(0, C, y0, y1, z0, z1, 1 if i else .6, .45, .85, emx=True, irr=.012)
        for x0, x1 in ((0, .18), (C-.18, C)): fiada(x0, x1, -q+.19, q-.19, z0, z1, 1, .4, .8, irr=.01)
    p.plano([(.15, -q+.15, .33), (C-.15, -q+.15, .33), (C-.15, q-.15, .33), (.15, q-.15, .33)], TERRA, 2); x = .4
    while x < C-.25: folhas(x, r.uniform(-.08, .08), .33, r.uniform(.34, .5), 18); (r.random() < .4) and flores(x, 0, .45, .36, 9, (0, 0, 1), .05); x += r.uniform(.42, .62)
    por(i0, a.x, a.y, math.atan2(b.y-a.y, b.x-a.x))
canteiro(8.9, 11.3, 2.95+.55); canteiro(33.0, 35.2, -3.6); canteiro(29.2, 32.0, 3.1); canteiro(37.5, 40.5, 3.1)
# talhas de barro encostadas nos muros
def talha(s, v, k): x, y = via(s, v); torno(x, y, 0, [(.11*k, 0), (.13*k, .03*k), (.25*k, .28*k), (.27*k, .44*k), (.2*k, .62*k), (.12*k, .7*k), (.12*k, .75*k), (.16*k, .79*k), (.14*k, .8*k), (.09*k, .7*k), (0, .66*k)], BARRO, 16)
for q in ((3.6, 4.6, 1), (4.15, 4.68, .82), (12.4, 4.6, .95), (30.6, -4.55, 1), (31.2, -4.6, .85), (36.6, -4.55, .9), (43.0, -4.55, 1.05), (43.65, -4.6, .8)): talha(*q)
# banca com toldo na curva: quatro paus, pano caído, tábua, cestos e talhas
i0 = len(p.v); LX, LY = 1.25, .95
for x in (-1, 1):
    for y, h in ((-1, 1.95), (1, 2.35)): viga((x*LX, y*LY, -.1), (x*LX, y*LY, h), .085, .085)
    viga((x*LX, -LY-.12, 1.93), (x*LX, LY+.1, 2.36), .06, .06)
viga((-LX-.15, -LY, 1.97), (LX+.15, -LY, 1.97), .07, .07); viga((-LX-.15, LY, 2.37), (LX+.15, LY, 2.37), .07, .07)
nx, ny = 8, 6; H_ = lambda i, j: (-LX-.12+(2*LX+.24)*i/nx, -LY-.3+(2*LY+.42)*j/ny, 1.94+.46*j/ny-.16*math.sin(math.pi*i/nx)*math.sin(math.pi*j/ny)-(.0 if j else .16+.05*math.sin(i*2.2)))
for i in range(nx):
    for j in range(ny): q = [H_(i, j), H_(i+1, j), H_(i+1, j+1), H_(i, j+1)]; U = [((i+a)/nx, (j+b)/ny) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]; p.face(q, U, PANO); p.face([(a, b, c-.012) for a, b, c in q][::-1], U[::-1], PANO)
for x in (-.62, .62): p.bloco(x-.09, x+.09, -.8, -.35, 0, .52, r, .015, MADEIRA)
for k in range(3): p.bloco(-1.0, 1.0, -.84+k*.18, -.84+(k+1)*.18-.01, .52, .58, r, .01, MADEIRA)
def cesto(x, y, z, k): torno(x, y, z, [(.13*k, 0), (.15*k, .02*k), (.2*k, .2*k), (.215*k, .22*k), (.2*k, .235*k), (.17*k, .2*k), (.11*k, .05*k), (0, .045*k)], MADEIRA, 14)
cesto(-.68, -.58, .58, .9); cesto(-.18, -.6, .58, .8); torno(.35, -.58, .58, [(.07, 0), (.12, .1), (.12, .16), (.06, .24), (.08, .28), (0, .26)], BARRO, 12); torno(.66, -.55, .58, [(.06, 0), (.1, .09), (.1, .14), (.05, .2), (.07, .23), (0, .22)], BARRO, 12); cesto(.75, .5, 0, 1.5); cesto(-.95, .55, 0, 1.3)
p.bloco(-.3, .22, .08, .44, 0, .4, r, .02, MADEIRA)
bx, by = via(20.2, 4.35); por(i0, bx, by, rumo(20.2))
print('BANCA', round(bx+138, 2), round(118-by, 2), 'giro', round(rumo(20.2), 3))
for n_, L in (('MUROS', ((2.2, 9.3, 5.15), (11.6, 16.9, 5.15), (26.2, 32.4, -5.1), (34.2, 39.4, -5.1), (41.0, 46.6, -5.1))), ('CANTEIROS', ((8.9, 11.3, 3.5), (33.0, 35.2, -3.6), (29.2, 32.0, 3.1), (37.5, 40.5, 3.1)))): print(n_, [[round(q, 2) for q in (via(a, v)[0]+138, 118-via(a, v)[1], via(b, v)[0]+138, 118-via(b, v)[1])] for a, b, v in L])
print('ARVORES', [[round(via(s, v)[0]+138, 2), round(118-via(s, v)[1], 2)] for s, v in ((10.4, 6.3), (14, 6.6), (6, 6.8), (29.5, -6.6), (36, -6.6), (43.5, -6.7), (33.3, 5.2), (25, 7))])
p.objeto('Rua')

# ================= trípode de bronze, 1,75 de altura =================
p, r = Peca(), Random(607)
torno(0, 0, .98, [(0, 0), (.16, .015), (.28, .08), (.355, .19), (.37, .29), (.345, .385), (.35, .40), (.41, .425), (.41, .455), (.36, .46), (.32, .40), (.33, .27), (0, .12)], BRONZE, 24)
for k in range(3):
    a = k*2.0944+.52; er, et = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); L = [(.52, .02, .05), (.50, .10, .045), (.475, .3, .036), (.455, .6, .036), (.44, .95, .042), (.43, 1.25, .05), (.415, 1.42, .055)]
    A_ = [[er*(R+dr*h*.8)+et*dt*h+Vector((0, 0, z)) for dr, dt in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for R, z, h in L]
    for P, T in zip(A_, A_[1:]): [p.plano([P[i], P[(i+1) % 4], T[(i+1) % 4], T[i]], BRONZE, 1) for i in range(4)]
    p.plano(A_[-1], BRONZE, 1); i0 = len(p.v)
    p.bloco(.44, .64, -.075, .075, 0, .07, r, .02, BRONZE); [p.bloco(.61, .69, q-.024, q+.024, 0, .05, r, .014, BRONZE) for q in (-.05, 0, .05)]; por(i0, 0, 0, a)   # pata de leão
    c = er*.40+Vector((0, 0, 1.585)); n, m = 18, 6                                               # argola em pé na borda
    for i in range(n):
        for j in range(m):
            f = lambda i, j: c+(et*math.cos(6.2832*i/n)+Vector((0, 0, 1))*math.sin(6.2832*i/n))*(.138+.026*math.cos(6.2832*j/m))+er*.026*math.sin(6.2832*j/m); p.plano([f(i, j), f(i+1, j), f(i+1, j+1), f(i, j+1)], BRONZE, 1)
    b = a+1.0472; q0, q1 = Vector((math.cos(a), math.sin(a), 0))*.455, Vector((math.cos(a+2.0944), math.sin(a+2.0944), 0))*.455; viga(q0+Vector((0, 0, .46)), q1+Vector((0, 0, .46)), .028, .028, BRONZE)
p.objeto('Tripode')
# ================= os gêmeos: guerreiros de bronze, de elmo, couraça, saiote de tiras, grevas, manto e lança (frente em -Y) =================
rng = np.random.default_rng(92); t = mist(base('4E5F45'), cor('6B7A56'), deg(onda(22), -1, 1.5)); t = mist(t, cor('6E9080'), .55*deg(onda(16), .6, 1.8)); VERDE = material('Bronze antigo', mist(t, cor('7A6A3C'), .55*deg(onda(12), .8, 2))*(1+.03*onda(2))[..., None])
def tubo(L, n=12, ach=1.0):
    """Membro ou tronco: L = [(centro, raio x, raio y)]; anéis perpendiculares ao caminho."""
    R = []
    for i, (c, rx, ry) in enumerate(L):
        d = (Vector(L[min(i+1, len(L)-1)][0])-Vector(L[max(i-1, 0)][0])).normalized(); u = (Vector((1, 0, 0))-d*d.x); u = (u if u.length > .2 else Vector((0, 1, 0))-d*d.y).normalized(); w = d.cross(u); R.append([Vector(c)+u*math.cos(6.28319*k/n)*rx+w*math.sin(6.28319*k/n)*ry for k in range(n)])
    for a, b in zip(R, R[1:]): [p.plano([a[k], a[(k+1) % n], b[(k+1) % n], b[k]], VERDE, 1) for k in range(n)]
    p.plano(R[-1], VERDE, 1); p.plano(R[0][::-1], VERDE, 1)
def gemeo(nome, m, seed, manto):                                                             # m = 1 ou -1: um é o espelho do outro
    global p, r
    p, r = Peca(), Random(seed); q = lambda x, y, z: (m*x, y, z)
    p.bloco(-.36, .36, -.32, .32, 0, .07, r, .02, VERDE)
    for x0, x1, x2, y1, y2 in ((.10, .125, .13, -.01, .02), (-.10, -.15, -.19, -.10, -.06)):     # pernas: uma de apoio, outra um passo à frente
        tubo([(q(x0, 0, .95), .098, .105), (q((x0+x1)/2, y1*.6, .76), .092, .098), (q(x1, y1, .575), .064, .068), (q(x1, y1-.012, .53), .068, .074), (q(x1, y1, .47), .06, .064), (q((x1+x2)/2, (y1+y2)/2+.02, .37), .07, .078), (q(x2, y2, .2), .046, .05), (q(x2, y2+.01, .12), .043, .05)])
        p.bloco(m*x2-.052, m*x2+.052, y2-.20, y2+.07, .065, .115, r, .02, VERDE); p.bloco(m*x2-.044, m*x2+.044, y2-.12, y2+.065, .1, .155, r, .02, VERDE)
        tubo([(q(x1, y1-.004, .575), .074, .08), (q(x1, y1-.012, .54), .08, .088), (q(x1, y1, .47), .068, .072), (q((x1+x2)/2, (y1+y2)/2+.02, .37), .078, .086), (q(x2, y2, .2), .053, .057)])   # grevas
    tubo([(q(0, 0, .80), .20, .165), (q(0, 0, .92), .185, .15), (q(0, 0, 1.03), .158, .125)], 18)       # túnica curta
    for fila, z0, z1, R0, R1 in ((0, .77, 1.02, .222, .172), (1, .87, 1.04, .205, .168)):             # tiras de couro do saiote
        for k in range(18):
            a = 6.28319*(k+.5*fila)/18; d = Vector((math.cos(a), math.sin(a)*.84, 0)); l = Vector((-math.sin(a), math.cos(a), 0))*.03; o = Vector((0, 0, 0)); A_ = [d*R0-l+Vector((0, 0, z0)), d*R0+l+Vector((0, 0, z0)), d*R1+l*.9+Vector((0, 0, z1)), d*R1-l*.9+Vector((0, 0, z1))]; p.plano(A_, VERDE, 1); p.plano([c-d*.014 for c in A_][::-1], VERDE, 1)
            for u, w in ((0, 1), (1, 2), (3, 0)): p.plano([A_[w], A_[u], A_[u]-d*.014, A_[w]-d*.014], VERDE, 1)
    tubo([(q(0, 0, 1.0), .165, .13), (q(0, 0, 1.03), .172, .135), (q(0, 0, 1.06), .16, .124), (q(0, -.005, 1.14), .163, .125), (q(0, -.015, 1.27), .19, .142), (q(0, -.01, 1.37), .2, .14), (q(0, 0, 1.44), .17, .115), (q(0, .005, 1.485), .09, .08)], 20)   # couraça
    for s in (-1, 1): tubo([((s*.075, -.128, 1.325), .06, .052), ((s*.075, -.152, 1.32), .045, .04), ((s*.075, -.162, 1.318), .02, .018)], 10); tubo([((s*.10, .09, 1.40), .035, .02), ((s*.105, 0, 1.478), .04, .022), ((s*.09, -.10, 1.41), .034, .02), ((s*.08, -.142, 1.33), .028, .016)], 8)
    for z in (1.10, 1.155, 1.21): p.bloco(-.006, .006, -.146, -.118, z-.02, z+.02, r, .003, VERDE); [p.bloco(s*.04-.032, s*.04+.032, -.143, -.115, z-.019, z+.019, r, .012, VERDE) for s in (-1, 1)]
    tubo([(q(0, .005, 1.47), .058, .062), (q(0, -.005, 1.56), .054, .058)], 12)                     # pescoço e rosto
    tubo([(q(0, -.035, 1.525), .03, .03), (q(0, -.03, 1.55), .058, .062), (q(0, -.018, 1.61), .076, .088), (q(0, -.008, 1.68), .083, .1), (q(0, 0, 1.74), .076, .092)], 14); p.bloco(-.013, .013, -.132, -.09, 1.605, 1.655, r, .008, VERDE)
    tubo([(q(0, .012, 1.565), .078, .07), (q(0, .012, 1.6), .1, .1), (q(0, .006, 1.655), .102, .112), (q(0, 0, 1.672), .108, .124), (q(0, 0, 1.69), .1, .114), (q(0, 0, 1.75), .092, .108), (q(0, .005, 1.8), .065, .08), (q(0, .008, 1.825), .02, .03)], 18)   # elmo aberto, com aba
    for s in (-1, 1): p.bloco(s*.086-.01, s*.086+.01, -.10, -.03, 1.55, 1.675, r, .008, VERDE)
    H_ = [((0, .135*math.cos(a)+.01, 1.7+.135*math.sin(a)), (0, .215*math.cos(a)+.012, 1.7+.215*math.sin(a))) for a in [-.75+k*.34 for k in range(11)]]
    for (a, b), (c, d) in zip(H_, H_[1:]):                                                        # crista
        for s in (-1, 1): P = [Vector(v)+Vector((s*.018, 0, 0)) for v in (a, b, d, c)]; p.plano(P if s < 0 else P[::-1], VERDE, 1)
        P = [Vector(b)+Vector((-.018, 0, 0)), Vector(b)+Vector((.018, 0, 0)), Vector(d)+Vector((.018, 0, 0)), Vector(d)+Vector((-.018, 0, 0))]; p.plano(P, VERDE, 1); p.plano(P[::-1], VERDE, 1)
    LX, LY_ = .40, -.20                                                                           # braço da lança erguido; o outro cai ao lado
    tubo([(q(.17, 0, 1.43), .07, .072), (q(.235, 0, 1.38), .066, .066), (q(.30, -.01, 1.22), .05, .052), (q(.325, -.02, 1.15), .046, .048), (q(.365, -.10, 1.22), .044, .044), (q(.392, -.17, 1.30), .032, .032)]); tubo([(q(LX, LY_+.005, 1.27), .04, .046), (q(LX, LY_, 1.32), .05, .054), (q(LX, LY_, 1.36), .042, .046)], 10)
    tubo([(q(-.17, 0, 1.43), .07, .072), (q(-.235, 0, 1.38), .066, .066), (q(-.27, .02, 1.22), .05, .052), (q(-.285, .025, 1.14), .046, .048), (q(-.29, -.02, 1.0), .042, .044), (q(-.285, -.05, .9), .03, .032)]); tubo([(q(-.285, -.055, .915), .026, .036), (q(-.28, -.065, .86), .034, .046), (q(-.272, -.08, .8), .024, .036)], 10)
    tubo([(q(LX, LY_, .07), .014, .014), (q(LX, LY_, 2.2), .014, .014)], 8); tubo([(q(LX, LY_, 2.19), .02, .02), (q(LX, LY_, 2.25), .04, .014), (q(LX, LY_, 2.32), .034, .012), (q(LX, LY_, 2.47), .002, .002)], 8)
    if manto:                                                                                    # manto curto nas costas, em pregas
        n = 14; G = lambda i, z: (m*(-.24+.48*i/n)*(1+.25*(1.42-z)), .125+.05*(1.42-z)+(.022*math.sin(i*1.9)+.03*math.cos((i/n-.5)*3))*(.4+1.42-z), z)
        for i in range(n):
            for a, b in zip((1.44, 1.3, 1.1, .9, .72), (1.3, 1.1, .9, .72, .56)): P = [G(i, b), G(i+1, b), G(i+1, a), G(i, a)]; p.plano(P, VERDE, 1); p.plano(P[::-1], VERDE, 1)
        tubo([(q(-.2, .11, 1.42), .035, .035), (q(-.16, -.05, 1.47), .04, .035), (q(0, -.13, 1.42), .042, .032), (q(.15, -.06, 1.46), .04, .035), (q(.2, .11, 1.42), .035, .035)], 8)
    p.objeto(nome)
gemeo('Castor', 1, 31, True); gemeo('Polux', -1, 32, False)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'tripodes.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
