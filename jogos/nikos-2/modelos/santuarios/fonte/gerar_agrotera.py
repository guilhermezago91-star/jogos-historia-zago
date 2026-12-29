"""Templo jônico de Ártemis Agrótera (prancha C09; D-183).
X = leste, Y = norte, Z para cima; origem no centro do templo (235,5; 106,5 no jogo), no chão. Entrada a leste (+X).
  blender.exe -b --factory-startup --python fonte/gerar_agrotera.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); _l = lambda n: (AQUI.parent/n).read_text(encoding='utf-8'); TRI, ODE = _l('gerar_tripodes.py'), _l('gerar_odeao.py')
exec(compile(TRI.split('# ================= recinto')[0], str(AQUI), 'exec'))
exec('rng = np.random.default_rng(93)'+ODE.split('rng = np.random.default_rng(93)')[1].split('M, F, H =')[0]); exec('def pedras('+ODE.split('def pedras(')[1].split('pedras([(')[0])
rng = np.random.default_rng(99); t = mist(base('E2D8C6'), cor('F0E9DB'), deg(onda(56), -1, 1.4)); t = mist(t, cor('CDBFA8'), .45*deg(onda(30), .8, 2.1)); MARM = material('Marmore claro', mist(t, cor('B5A48C'), .3*deg(onda(5), 1.9, 2.8))*(1+.015*onda(2))[..., None])
SOMB = material('Marmore sombreado', t*.70*(1+.02*onda(3))[..., None])
rng = np.random.default_rng(100); t = mist(base('C98F35'), cor('DDAA50'), deg(onda(24), -1, 1.4)); OCRE = material('Pintura ocre', t*(1+.03*onda(3))[..., None])
PAR = PEDRA; PEDRA = MARM
# ================= templo, feito com a frente em -Y e girado para leste =================
p, r = Peca(), Random(1401); A, B, S = 6.35, 2.95, .6; T_ = S+4.1; CY, BL, E = 4.05, 2.72, .38; PO, HP = .85, 3.05
for i, k in enumerate((.56, .28, 0)):
    z0, z1 = (-.3 if i == 0 else i*.2), (i+1)*.2; L, W = A+k, B+k; p.bloco(-W+.05, W-.05, -L+.05, L-.05, z0, z1-.012, r, mat=JUNTA)
    for s in (-1, 1): a, b = sorted((s*L, s*(L-.42))); fiada(-W, W, a, b, z0, z1, 1 if i % 2 else .7, .9, 1.4, emx=True); a, b = sorted((s*W, s*(W-.42))); fiada(a, b, -L+.43, L-.43, z0, z1, .6 if i % 2 else 1, .9, 1.4)
nx, ny = 6, 13; ex, ey = 2*(B-.43)/nx, 2*(A-.43)/ny
for i in range(nx):
    for j in range(ny): x0, y0 = -B+.43+i*ex, -A+.43+j*ey; p.bloco(x0+.006, x0+ex-.006, y0+.006, y0+ey-.006, S-.05, S+.008, r, .01)
PEDRA = PAR; n = 9; FI = [S+k*(T_-S)/n for k in range(n+1)]
def nuc(x0, x1, y0, y1): x0, x1 = sorted((x0, x1)); p.bloco(x0+.03, x1-.03, y0+.03, y1-.03, S, T_-.01, r, mat=JUNTA)
nuc(-BL, BL, CY-E, CY); [(nuc(s*BL, s*(BL-E), -CY+.1, CY-.1), nuc(s*(BL-.03), s*(PO+.15), -CY, -CY+E)) for s in (-1, 1)]
for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
    d = 1 if i % 2 else .55; fiada(-BL+.42, BL-.42, CY-E, CY, z0, z1, d, .8, 1.3, emx=True, irr=.004)
    for s in (-1, 1):
        a, b = sorted((s*BL, s*(BL-E))); fiada(a, b, -CY+.43, CY-.43, z0, z1, d, .8, 1.35, irr=.004)
        a, b = sorted((s*(BL-.42), s*(PO+.14))); fiada(a, b, -CY, -CY+E-.01, z0, z1, d, .55, .95, emx=True, irr=.003)
        if z1 > S+HP+.1: a, b = sorted((s*(PO+.14), 0)); fiada(a, b, -CY+.01, -CY+E-.02, max(z0, S+HP+.02), z1, 1, 1.5, 2, emx=True)
PEDRA = MARM
for s in (-1, 1):
    for y in (-CY, CY-.42):                                                                    # antas nas quinas
        a, b = sorted((s*(BL+.05), s*(BL-.42))); y0, y1 = (y-.05, y+.42) if y < 0 else (y, y+.47); p.bloco(a, b, y0, y1, S, S+.16, r, .02); p.bloco(a+.025, b-.025, y0+.025, y1-.025, S+.16, T_-.24, r, .015); p.bloco(a-.02, b+.02, y0-.02, y1+.02, T_-.24, T_-.12, r, .02); p.bloco(a-.05, b+.05, y0-.05, y1+.05, T_-.12, T_, r, .02)
    a, b = sorted((s*PO, s*(PO+.2))); p.bloco(a, b, -CY-.07, -CY+E+.02, S, S+HP, r, .015)
    for k in range(4): viga((s*(PO+.06), -CY+E+.13+k*.2, S+.02), (s*(PO+.06), -CY+E+.13+k*.2, S+HP-.04), .19, .06)
    for z in (.35, 1.45, 2.55): viga((s*(PO+.01), -CY+E+.05, S+z), (s*(PO+.01), -CY+E+.82, S+z), .04, .14)
p.bloco(-PO-.32, PO+.32, -CY-.11, -CY+E+.02, S+HP, S+HP+.22, r, .015); p.bloco(-PO-.4, PO+.4, -CY-.18, -CY+.05, S+HP+.22, S+HP+.32, r, .025)
def jonica(x, y, z, h, r0=.36, r1=.30, n=16):
    """Coluna jônica: base de anéis, fuste com caneluras, volutas de frente e de trás."""
    torno(x, y, z, [(r0*1.42, 0), (r0*1.46, .05), (r0*1.36, .10), (r0*1.14, .125), (r0*1.16, .17), (r0*1.27, .21), (r0*1.15, .255), (r0*1.02, .27)], PEDRA, 18)
    N = n*2; d = (r.random(), r.random()); z0, z1 = z+.27, z+h-.42; pt = lambda k, zz, R: (x+R*(1 if k % 2 else .915)*math.cos(6.28319*k/N), y+R*(1 if k % 2 else .915)*math.sin(6.28319*k/N), zz); L = [(z0, r0), (z0+(z1-z0)*.4, r0-(r0-r1)*.3), (z1, r1)]
    for (a, Ra), (b, Rb) in zip(L, L[1:]):
        for k in range(N): q = lambda k_, zz: (d[0]+k_*Ra*3.14/n/2, d[1]+zz/2); p.face([pt(k, a, Ra), pt(k+1, a, Ra), pt(k+1, b, Rb), pt(k, b, Rb)], [q(k, a), q(k+1, a), q(k+1, b), q(k, b)], PEDRA)
    c = z+h-.42; torno(x, y, c, [(r1, 0), (r1*1.08, .012), (r1*1.08, .04), (r1*1.02, .05), (r1*1.3, .13), (r1*1.36, .19), (r1*1.2, .2)], PEDRA, 16)
    for k in range(16):                                                                         # óvalos
        a = 6.28319*k/16; e, l = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); o = Vector((x, y, c)); V = [o+e*(r1*1.12)+Vector((0, 0, .055)), o+e*(r1*1.33)+l*.034+Vector((0, 0, .12)), o+e*(r1*1.42)+Vector((0, 0, .18)), o+e*(r1*1.33)-l*.034+Vector((0, 0, .12))]; p.plano(V, PEDRA)
    RV, XV, D = .185, .37, .30; zc = c+.17
    p.bloco(x-XV, x+XV, y-D+.02, y+D-.02, c+.215, c+.345, r, .01); p.bloco(x-XV-.10, x+XV+.10, y-D-.03, y+D+.03, c+.345, c+.42, r, .02)
    for f in (-1, 1): a, b = sorted((y+f*(D-.03), y+f*(D+.012))); p.bloco(x-XV, x+XV, a, b, c+.325, c+.352, r, .006); p.bloco(x-XV+.12, x+XV-.12, a, b, c+.205, c+.23, r, .006)
    for s in (-1, 1):
        cx = x+s*XV; m = 14; perf = [(-D, RV), (-D*.55, RV*.86), (0, RV*.78), (D*.55, RV*.86), (D, RV)]; P = lambda k, v, R: (cx+R*math.cos(6.28319*k/m), y+v, zc+R*math.sin(6.28319*k/m))
        for (u, Ru), (v, Rv) in zip(perf, perf[1:]): [p.plano([P(k, u, Ru), P(k, v, Rv), P(k+1, v, Rv), P(k+1, u, Ru)], PEDRA) for k in range(m)]
        for f in (-1, 1):
            q = [P(k, f*D, RV) for k in range(m)]; p.plano(q if f < 0 else q[::-1], SOMB); M = 32; giro = 2.4                   # espiral em relevo
            def ep(k, fora, alto): t = k/M; R = RV*(1-t)**1.05*.93+.030; R = R-(0 if fora else .030-.012*t); a = math.pi/2+s*(-1)*t*giro*6.28319; return (cx+R*math.cos(a), y+f*(D+(.024 if alto else 0)), zc+R*math.sin(a))
            for k in range(M):
                Q = [Vector(ep(k, 1, 1)), Vector(ep(k+1, 1, 1)), Vector(ep(k+1, 0, 1)), Vector(ep(k, 0, 1))]; n_ = (Q[1]-Q[0]).cross(Q[2]-Q[0]); p.plano(Q if n_.y*f > 0 else Q[::-1], PEDRA)
            q = [(cx+.034*math.cos(6.28319*k/10), y+f*(D+.03), zc+.034*math.sin(6.28319*k/10)) for k in range(10)]; p.plano(q if f < 0 else q[::-1], PEDRA)
for f in (-1, 1):
    for i in range(4): jonica(-2.46+i*1.64, f*5.88, S, 4.1)
# entablamento: arquitrave em três faixas, friso azul com palmetas ocres, dentículos e cornija
AX, AY = 2.76, 6.18
def anel(d, z0, z1, dv, mat=None):
    global PEDRA
    q = PEDRA; PEDRA = mat or PEDRA
    for s in (-1, 1): a, b = sorted((s*(AX+d), s*(AX-.5))); fiada(a, b, -AY-d, AY+d, z0, z1, dv, 1.4, 2.0); a, b = sorted((s*(AY+d), s*(AY-.6))); fiada(-AX+.5, AX-.5, a, b, z0, z1, dv, 1.5, 1.9, emx=True)
    PEDRA = q
anel(-.04, T_, T_+.13, .8); anel(-.015, T_+.13, T_+.26, .8); anel(.01, T_+.26, T_+.39, .8); anel(.05, T_+.39, T_+.44, 1); anel(-.01, T_+.44, T_+.84, .7, AZUL); anel(.04, T_+.84, T_+.88, 1); anel(.24, T_+.98, T_+1.12, .9)
anel(.03, T_+.88, T_+.98, 1)
def palmeta(o, l, k=1):                                                                        # o = pé da palmeta na parede; l = direção ao longo da parede
    nn = l.cross(Vector((0, 0, 1)))*.008; o = o+nn
    for f in range(-2, 3): a = f*.55; d = (l*math.sin(a)+Vector((0, 0, math.cos(a))))*(.21 if f == 0 else .18)*k; w = (l*math.cos(a)-Vector((0, 0, math.sin(a))))*.026*k; p.plano([o, o+d*.6+w, o+d, o+d*.6-w], OCRE)
    p.plano([o-l*.085*k-Vector((0, 0, .05*k)), o+l*.085*k-Vector((0, 0, .05*k)), o+l*.05*k, o-l*.05*k], OCRE)
for s in (-1, 1):
    for i in range(11): palmeta(Vector((-2.5+i*.5, s*(AY+.012), T_+.545)), Vector((-s, 0, 0)))
    for i in range(25): palmeta(Vector((s*(AX+.012), -6.0+i*.5, T_+.545)), Vector((0, s, 0)))
    for z in (T_+.455, T_+.80): a, b = sorted((s*(AY-.01), s*(AY+.004))); p.bloco(-AX, AX, a, b, z, z+.028, r, .002, OCRE); a, b = sorted((s*(AX-.01), s*(AX+.004))); p.bloco(a, b, -AY, AY, z, z+.028, r, .002, OCRE)
    for i in range(21): x = -2.8+i*.28; a, b = sorted((s*(AY+.02), s*(AY+.13))); p.bloco(x-.07, x+.07, a, b, T_+.885, T_+.975, r, .006)
    for i in range(45): y = -6.16+i*.28; a, b = sorted((s*(AX+.02), s*(AX+.13))); p.bloco(a, b, y-.07, y+.07, T_+.885, T_+.975, r, .006)
XB, ZB = 3.16, T_+1.12; ZC = ZB+1.35; YF = AY+.24
for f in (-1, 1):                                                                              # frontões, cornija inclinada e palmetas de pedra no alto
    y = f*(AY-.02); q = [(-AX-.2, y, ZB), (AX+.2, y, ZB), (0, y, ZC-.15)]; p.plano(q if f < 0 else q[::-1], PEDRA)
    for l in (-1, 1): viga((l*(XB-.06), y+f*.16, ZB), (0, y+f*.16, ZC-.055), .38, .15, PEDRA); viga((l*(XB-.45), y+f*.03, ZB+.05), (0, y+f*.03, ZC-.23), .05, .05, AZUL)
    for x, z, k in ((0, ZC+.02, 1), (-XB+.1, ZB+.05, .8), (XB-.1, ZB+.05, .8)):
        yy = f*(YF-.12); p.bloco(x-.13*k, x+.13*k, yy-.1, yy+.1, z-.05, z+.1*k, r, .015); torno(x, yy, z+.1*k, [(.05*k, 0), (.13*k, .06*k), (.15*k, .17*k), (.1*k, .29*k), (.03*k, .38*k), (0, .4*k)], PEDRA, 12)
# interior: tesouras de madeira à vista e mesa de ofertas
for i in range(7):
    y = -3.45+i*1.15; viga((-2.4, y, T_+.2), (2.4, y, T_+.2), .18, .22); viga((0, y, T_+.3), (0, y, ZC-.25), .15, .15); [viga((s*2.5, y, ZB+.0), (0, y, ZC-.22), .14, .16) for s in (-1, 1)]; [viga((s*1.25, y, T_+.3), (s*.1, y, ZC-.6), .1, .1) for s in (-1, 1)]
for f in (-1, 1): [viga((-2.3, f*(4.45+k*.45), T_+.18), (2.3, f*(4.45+k*.45), T_+.18), .13, .16) for k in range(3)]; p.plano([(-2.3, f*3.9, T_+.28), (2.3, f*3.9, T_+.28), (2.3, f*5.7, T_+.28), (-2.3, f*5.7, T_+.28)][::1 if f < 0 else -1], MADEIRA, 2)
p.bloco(-.72, .72, .95, 1.65, S, S+.12, r, .02); p.bloco(-.6, .6, 1.03, 1.57, S+.12, S+.82, r, .015); p.bloco(-.7, .7, .95, 1.65, S+.82, S+.94, r, .02)
for x, k in ((-.4, .9), (.05, 1.1), (.42, .8)): torno(x, 1.3, S+.94, [(0, 0), (.06*k, 0), (.14*k, .06*k), (.18*k, .11*k), (.12*k, .06*k), (0, .04*k)], BARRO, 16)
por(0, 0, 0, math.pi/2); p.objeto('Agrotera templo')
p = Peca(); r = Random(1402); telhado(XB, ZB, ZC, -YF-.02, YF+.02, 24, 8); por(0, 0, 0, math.pi/2); p.objeto('Agrotera telhado')

# ================= pátio, altar com guirlandas, muretas e plantas =================
p, r = Peca(), Random(1403); PEDRA = PAR
malha(7.0, 14.6, -5.4, 5.4, 7, 10); malha(-7.4, 7.0, -5.4, -3.6, 13, 2); malha(-7.4, 7.0, 3.6, 5.4, 13, 2); malha(-9.2, -7.0, -5.4, 5.4, 2, 10)
PEDRA = MARM; X = 11.0
p.bloco(X-.85, X+.85, -1.55, 1.55, -.1, .16, r, .025); p.bloco(X-.72, X+.72, -1.42, 1.42, .16, .28, r, .02); p.bloco(X-.55, X+.55, -1.22, 1.22, .28, .86, r, .015); p.bloco(X-.62, X+.62, -1.3, 1.3, .86, .93, r, .02); p.bloco(X-.7, X+.7, -1.38, 1.38, .93, 1.05, r, .025)
for q in (-1, 1): p.bloco(X-.7, X+.7, q*1.29-.09, q*1.29+.09, 1.05, 1.16, r, .03)
for x, y in ((-.2, -.75), (.22, -.45), (-.2, .62), (.2, .85)): torno(X+x, y, 1.05, [(0, 0), (.05, 0), (.11, .045), (.14, .085), (.1, .05), (0, .03)], BARRO, 14)
torno(X, .06, 1.05, [(.1, 0), (.17, .02), (.28, .09), (.3, .12), (.26, .11), (.15, .04), (0, .035)], BRONZE, 18)
def guirlanda(a, b, nn, h=.24):
    a, b, nn = Vector(a), Vector(b), Vector(nn); l = (b-a).normalized(); N = max(8, round((b-a).length/.045))
    for k in range(N+1):
        t = k/N; c = a+(b-a)*t+nn*.03-Vector((0, 0, h*4*t*(1-t)))
        for f in (-1.1, -.35, .35, 1.1): an = f+(t-.5)*.9; d = (l*math.sin(an)*.8+Vector((0, 0, -math.cos(an)))+nn*.35).normalized()*.105; w = d.cross(nn).normalized()*.028; q = [c, c+d*.5+w, c+d, c+d*.5-w]; w_ = .25+r.uniform(.04, .16); UV = [(w_, .12), (w_+.02, .5), (w_, .97), (w_, .5)]; p.face(q, UV, FOLHA); p.face(q[::-1], UV[::-1], FOLHA)
for s in (-1, 1): [guirlanda((X+s*.56, y0, .82), (X+s*.56, y0+.8, .82), (s, 0, 0)) for y0 in (-1.2, -.4, .4)]; guirlanda((X-.5, s*1.23, .82), (X+.5, s*1.23, .82), (0, s, 0))
PEDRA = PAR
pedras([(-10.2, -3.2), (-10.2, -7.0), (-5.4, -7.0)], .95, 21); pedras([(-5.4, -7.0), (-1.6, -7.0)], .62, 22); pedras([(1.4, -7.0), (5.6, -7.0)], .72, 23); pedras([(7.2, 7.0), (14.0, 7.0)], .8, 24); pedras([(-10.0, 7.0), (-3.0, 7.0)], .72, 25)
for i, a in enumerate(((-.9, -7.1, 0, .4, .34, .26), (6.4, -7.1, 0, .44, .36, .3), (6.5, 7.1, 0, .36, .3, .26), (-2.3, 7.0, 0, .4, .32, .26), (15.2, -4.6, 0, .4, .34, .24), (-10.3, -2.4, 0, .36, .34, .26))): rocha(*a, 1400+i)
for x, y, R in ((-8.6, -6.2, .8), (-4.2, -6.1, .7), (3.4, -6.1, .75), (8.4, 6.2, .8), (12.4, 6.1, .75), (-6.6, 6.2, .75), (-9.4, 1.6, .7)):   # loendros floridos
    folhas(x, y, 0, R*1.25, 44, tons=(1, 1, 2, 1)); folhas(x+.1, y, R*.45, R, 34, tons=(1, 1, 2, 1)); flores(x, y, R*.35, R*1.05, 34, (0, 0, 1), .085)
for i in range(40):
    k = i % 4; x, y = (r.uniform(-9, 14), -5.65+r.uniform(-.25, .2)) if k == 0 else (r.uniform(-9, 14), 5.65+r.uniform(-.2, .25)) if k == 1 else (14.9+r.uniform(-.3, .3), r.uniform(-5, 5)) if k == 2 else (r.uniform(-9.8, 5.4), -6.55); folhas(x, y, 0, r.uniform(.26, .44), 14)
for a in ((7.8, 5.9, 0, .36, 16), (-1.0, -6.2, 0, .36, 16), (5.4, -6.2, 0, .34, 14), (14.4, -5.9, 0, .34, 15)): lavanda(*a)
p.objeto('Agrotera patio')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'agrotera.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
