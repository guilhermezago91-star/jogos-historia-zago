"""Teseion (prancha C01; D-181). Usa materiais e peças de gerar_santuarios.py, gerar_tripodes.py e gerar_odeao.py.
X = leste, Y = norte, Z para cima; origem no centro do lote (76; 37,17 no jogo), no chão. Rua e entrada ao sul (-Y).
  blender.exe -b --factory-startup --python fonte/gerar_teseion.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); _l = lambda n: (AQUI.parent/n).read_text(encoding='utf-8'); TRI, _o = _l('gerar_tripodes.py'), _l('gerar_odeao.py')
exec(compile(TRI.split('# ================= recinto')[0], str(AQUI), 'exec'))
exec('rng = np.random.default_rng(93)'+_o.split('rng = np.random.default_rng(93)')[1].split('M, F, H =')[0])                  # calcário dourado, o mesmo do Odeão
exec('def canelada('+_o.split('def canelada(')[1].split('HC = 3.35')[0]); exec('def pano('+_o.split('def pano(')[1].split('def espigao(')[0])
rng = np.random.default_rng(95); t = mist(base('9A3F2E'), cor('AE5340'), deg(onda(36), -1, 1.4)); VERMELHO = material('Pintura vermelha', mist(t, cor('C9B08C'), .5*deg(onda(7), 1.5, 2.3))*(1+.03*onda(2))[..., None])

# ================= recinto: muro, portão, caminho, altar, bancos e cobertas =================
p, r = Peca(), Random(801); BX, YN, YS, G, HM = 8.5, 6.75, -6.65, .4, 2.12
p.plano([(-BX+.2, YS+.2, .05), (BX-.2, YS+.2, .05), (BX-.2, YN-.2, .05), (-BX+.2, YN-.2, .05)], TERRA, 3)
FM = (-.3, .42, .86, 1.28, 1.70, HM)
def muro_(x0, y0, x1, y1):
    i0 = len(p.v); C = math.hypot(x1-x0, y1-y0); p.bloco(.03, C-.03, -G/2+.04, G/2-.04, -.3, HM-.02, r, mat=JUNTA)
    for i, (z0, z1) in enumerate(zip(FM, FM[1:])): fiada(0, C, -G/2, G/2, z0, z1, 1 if i % 2 else .55, .7, 1.3, emx=True, irr=.008)
    fiada(-.03, C+.03, -G/2-.05, G/2+.05, HM, HM+.18, .8, .9, 1.5, emx=True); por(i0, x0, y0, math.atan2(y1-y0, x1-x0))
g = G/2; muro_(-BX, YN-g, BX, YN-g)
for s in (-1, 1):
    muro_(s*(BX-g), YS+G, s*(BX-g), YN-G); a, b = sorted((s*1.8, s*BX)); muro_(a, YS+g, b, YS+g)
    for z0, z1 in ((-.3, .5), (.5, 1.1), (1.1, 1.7), (1.7, 2.3), (2.3, 2.62)): p.bloco(s*1.8-.3, s*1.8+.3, YS+g-.3, YS+g+.3, z0+.004, z1-.004, r, .02)
    p.bloco(s*1.8-.38, s*1.8+.38, YS+g-.38, YS+g+.38, 2.62, 2.80, r, .035)
    for k in range(6): viga((s*(1.62+k*.21), YS+.6, .1), (s*(1.62+k*.21), YS+.6, 2.1), .2, .06)          # folha do portão, toda aberta, encostada no muro (D-184)
    for z in (.35, 1.05, 1.75): viga((s*1.52, YS+.655, z), (s*2.77, YS+.655, z), .05, .13)
malha(-1.3, 1.3, YS-.1, -2.12, 4, 6); malha(-2.2, 2.2, YS-1.7, YS-.1, 6, 2)                              # caminho do portão ao templo e lajes na rua
y = -3.6; p.bloco(-.95, .95, y-.72, y+.72, 0, .34, r, .03)                                               # altar: base larga, onde se senta
for i, (z0, z1) in enumerate(((.34, .62), (.62, .92))): fiada(-.6, .6, y-.42, y+.42, z0, z1, 1 if i else .6, .5, .8, irr=.004)
p.bloco(-.7, .7, y-.52, y+.52, .92, 1.06, r, .025); torno(0, y, 1.06, [(.12, 0), (.2, .03), (.34, .13), (.36, .17), (.31, .16), (.18, .06), (0, .05)], BRONZE, 20)
for s in (-1, 1):                                                                                      # grinalda de folhas dos dois lados
    for k in range(15):
        u = -1+k/7; c = Vector((u*.36, y+s*.44, .84-.24*(1-u*u)))
        for f in (-1, 0, 1): d = Vector((math.sin(f*.9+u), 0, -math.cos(f*.9+u)))*.09; l = Vector((-d.z, 0, d.x))*.3; q = [c, c+d*.5+l, c+d, c+d*.5-l]; w_ = .25+r.uniform(.04, .16); UV = [(w_, .12), (w_+.02, .5), (w_, .97), (w_, .5)]; p.face(q, UV, FOLHA); p.face(q[::-1], UV[::-1], FOLHA)
for s in (-1, 1):                                                                                      # bancos de pedra junto dos muros
    p.bloco(s*7.6-.25, s*7.6+.25, -3.25, -1.55, .40, .52, r, .025); [p.bloco(s*7.6-.2, s*7.6+.2, w-.12, w+.12, 0, .40, r, .02) for w in (-3.0, -1.8)]
    c = s*6.0                                                                                           # coberta de madeira do painel
    for x in (-1.85, 1.85):
        for w, h in ((4.05, 2.66), (2.0, 2.26)): viga((c+x, w, 0), (c+x, w, h), .15, .15); p.bloco(c+x-.16, c+x+.16, w-.16, w+.16, -.1, .1, r, .02)
        viga((c+x, 1.8, 2.27), (c+x, 4.3, 2.76), .12, .14)
    for w, z in ((2.0, 2.33), (4.05, 2.73)): viga((c-2.0, w, z), (c+2.0, w, z), .13, .14)
    for k in range(9): viga((c-1.8+k*.45, 1.78, 2.38), (c-1.8+k*.45, 4.32, 2.87), .07, .07)
    pano((c-2.08, 1.72, 2.42), (1, 0, 0), (0, 2.66, .52), 4.16, math.hypot(2.66, .52), 0, 0)
    fiada(c-1.75, c+1.75, 3.93, 4.2, 0, .42, .8, .6, .95, emx=True)
    for k in range(9): viga((c-1.56+k*.39, 4.09, .42), (c-1.56+k*.39, 4.09, 2.2), .385, .05)
    for z in (.47, 2.14): viga((c-1.78, 4.02, z), (c+1.78, 4.02, z), .1, .11)
    for x in (-1.73, 1.73): viga((c+x, 4.02, .42), (c+x, 4.02, 2.2), .11, .1)
for i, a in enumerate(((-3.9, -4.9, .05, .5, .4, .36), (-3.3, -5.3, .05, .28, .24, .2), (4.0, -.9, .05, .3, .26, .22), (-4.4, .6, .05, .36, .3, .28), (6.9, -5.6, .05, .36, .3, .26), (4.6, 5.9, .05, .4, .34, .3), (-7.4, 5.9, .05, .34, .3, .26))): rocha(*a, 800+i)
for a in ((-2.6, -5.9, .05, .42, 18), (2.7, -5.9, .05, .42, 18), (-7.7, -5.6, .05, .5, 20), (7.8, -4.3, .05, .44, 18), (-7.8, -.7, .05, .4, 16), (7.8, .5, .05, .42, 17), (-3.75, 2.6, .05, .4, 16), (3.75, 1.2, .05, .38, 16), (-5.6, 5.2, .05, .6, 24), (-4.5, 5.6, .05, .5, 20), (7.6, 5.4, .05, .55, 22), (5.6, 5.3, .05, .5, 20), (-2.6, -2.5, .05, .34, 14), (2.7, -2.45, .05, .34, 14), (-5.5, YS-.25, 0, .4, 16), (-3.2, YS-.22, 0, .3, 13), (4.4, YS-.25, 0, .4, 16), (7.0, YS-.22, 0, .34, 14)): folhas(*a)
p.objeto('Teseion recinto')

# ================= templo: 7,4 x 5,6, quatro colunas de 3,1; feito em volta da origem e levado para Y = 2,2 =================
p, r = Peca(), Random(802); A, B, S = 3.7, 2.8, .6; T_ = S+3.1; FR, BL, FU = -1.75, 2.55, 3.5; E = .36; PO, HP = .68, 2.45
for i, k in enumerate((.56, .28, 0)):
    z0, z1 = (-.3 if i == 0 else i*.2), (i+1)*.2; L, W = A+k, B+k; p.bloco(-W+.05, W-.05, -L+.05, L-.05, z0, z1-.012, r, mat=JUNTA)
    for s in (-1, 1): a, b = sorted((s*L, s*(L-.4))); fiada(-W, W, a, b, z0, z1, 1 if i % 2 else .7, .85, 1.3, emx=True); a, b = sorted((s*W, s*(W-.4))); fiada(a, b, -L+.41, L-.41, z0, z1, .6 if i % 2 else 1, .85, 1.3)
for i in range(7):
    for j in range(9): x0, y0 = -2.4+i*.6857, -3.3+j*.733; p.bloco(x0+.006, x0+.68, y0+.006, y0+.727, S-.05, S+.008, r, .01)
FI = [S+k*3.1/7 for k in range(8)]
def nucleo(x0, x1, y0, y1): p.bloco(x0+.03, x1-.03, y0+.03, y1-.03, S, T_-.01, r, mat=JUNTA)
nucleo(-BL, BL, FU-E, FU); [nucleo(*sorted((s*BL, s*(BL-E))), FR+.1, FU-.1) for s in (-1, 1)]
for i, (z0, z1) in enumerate(zip(FI, FI[1:])):
    d = 1 if i % 2 else .55; fiada(-BL, BL, FU-E, FU, z0, z1, d, .75, 1.25, emx=True, irr=.004)
    for s in (-1, 1):
        a, b = sorted((s*BL, s*(BL-E))); fiada(a, b, FR+E, FU-E-.01, z0, z1, d, .75, 1.25, irr=.004)
        a, b = sorted((s*BL, s*(PO+.12))); fiada(a, b, FR, FR+E-.01, z0, z1, d, .6, 1.05, emx=True, irr=.003); z0 < S+HP-.1 or fiada(*sorted((s*(PO+.12), 0)), FR+.01, FR+E-.02, max(z0, S+HP+.02), z1, 1, 1.5, 2, emx=True)
    if i == 0:
        for s in (-1, 1): a, b = sorted((s*(BL-.05), s*(PO+.15))); nucleo(a, b, FR, FR+E)
for s in (-1, 1):
    a, b = sorted((s*PO, s*(PO+.16))); p.bloco(a, b, FR-.06, FR+E+.02, S, S+HP, r, .012)
    for k in range(4): viga((s*(PO+.05), FR+E+.12+k*.165, S+.02), (s*(PO+.05), FR+E+.12+k*.165, S+HP-.04), .155, .055)   # folhas abertas para dentro
    for z in (.3, 1.2, 2.05): viga((s*(PO+.01), FR+E+.05, S+z), (s*(PO+.01), FR+E+.68, S+z), .04, .12)
p.bloco(-PO-.24, PO+.24, FR-.1, FR+E+.02, S+HP, S+HP+.2, r, .015)
for z in (.12, .82): viga((-PO, FR+.12, S+z), (PO, FR+.12, S+z), .06, .07)                                  # grade baixa na porta: vê-se o herói sem entrar
for k in range(8): viga((-PO+.09+k*.169, FR+.12, S+.05), (-PO+.09+k*.169, FR+.12, S+.92), .035, .035)
p.bloco(-.62, .62, 2.0, 3.0, S, S+.16, r, .02); p.bloco(-.5, .5, 2.08, 2.92, S+.16, S+.72, r, .02); p.bloco(-.57, .57, 2.02, 2.98, S+.72, S+.84, r, .02)      # pedestal da estátua
for i in range(4): canelada(-2.12+i*4.24/3, -3.22, S, 3.1, .37, .295, 16)
def anel(d, z0, z1, dv):
    for s in (-1, 1):
        a, b = sorted((s*(BL+d), s*(BL-.46))); fiada(a, b, -A+.06-d, FU+d, z0, z1, dv, 1.0, 1.7); y0, y1 = (-A+.06-d, -A+.86) if s < 0 else (FU-.44, FU+d); fiada(-BL+.46, BL-.46, y0, y1, z0, z1, dv, 1.2, 1.8, emx=True)
anel(.03, T_, T_+.32, .8); anel(.07, T_+.32, T_+.37, 1); anel(.01, T_+.37, T_+.69, .7); anel(.2, T_+.69, T_+.81, .9)
def trig(x, y, ex, s):
    for k in (-1, 0, 1):
        q = k*.085
        if ex: a, b = sorted((y, y+s*.045)); p.bloco(x+q-.034, x+q+.034, a, b, T_+.38, T_+.685, r, .008, AZUL)
        else: a, b = sorted((x, x+s*.045)); p.bloco(a, b, y+q-.034, y+q+.034, T_+.38, T_+.685, r, .008, AZUL)
for s in (-1, 1):                                                                                      # tríglifos azuis e filete vermelho
    y = (-A+.05) if s < 0 else (FU+.01); [trig(-2.4+i*.6, y, True, s) for i in range(9)]; [trig(s*(BL+.01), -3.45+i*.62, False, s) for i in range(12)]
    a, b = sorted((y+s*.02, y+s*.075)); p.bloco(-BL-.07, BL+.07, a, b, T_+.325, T_+.365, r, .004, VERMELHO); a, b = sorted((s*(BL+.03), s*(BL+.085))); p.bloco(a, b, -A, FU, T_+.325, T_+.365, r, .004, VERMELHO)
for i in range(8): p.bloco(-2.4+i*.6+.14, -2.4+i*.6+.46, -A+.03, -A+.052, T_+.40, T_+.67, r, .004, VERMELHO) if i % 2 else None
YF, XB, ZB = -A-.16, 3.06, T_+.81; ZC = ZB+1.3
for y, s in ((-A+.12, -1), (FU-.1, 1)):
    q = [(-BL-.18, y, ZB), (BL+.18, y, ZB), (0, y, ZC-.15)]; p.plano(q if s < 0 else q[::-1], PEDRA)
    for l in (-1, 1): viga((l*(XB-.06), y+s*.16, ZB), (0, y+s*.16, ZC-.055), .36, .14, PEDRA); viga((l*(XB-.42), y+s*.03, ZB+.05), (0, y+s*.03, ZC-.22), .05, .05, VERMELHO)
for y in (YF+.1, FU+.05):
    for x, z, k in ((0, ZC+.08, 1), (-XB+.08, ZB+.06, .7), (XB-.08, ZB+.06, .7)):
        for f in range(-2, 3): a = f*.42; c = Vector((x, y, z)); d = Vector((math.sin(a), 0, math.cos(a)))*.3*k; l = Vector((d.z, 0, -d.x))*.17; q = [c, c+d*.6+l, c+d, c+d*.6-l]; p.plano(q, PEDRA); p.plano(q[::-1], PEDRA)
for i in range(12): viga((-2.4, -3.3+i*.58, T_+.2), (2.4, -3.3+i*.58, T_+.2), .15, .2)                      # forro de tábuas sobre barrotes
p.plano([(-2.4, -3.5, T_+.31), (-2.4, 3.4, T_+.31), (2.4, 3.4, T_+.31), (2.4, -3.5, T_+.31)], MADEIRA, 2)
por(0, 0, 2.2, 0); p.objeto('Teseion templo')
p = Peca(); r = Random(803); telhado(XB, ZB, ZC, -A-.12, A-.02, 16, 8); por(0, 0, 2.2, 0); p.objeto('Teseion telhado')
# ================= estátua do herói, em mármore: o guerreiro dos Dióscuros, em outra pedra =================
exec('def tubo('+TRI.split('def tubo(')[1].split("gemeo('Castor'")[0])
rng = np.random.default_rng(96); t = mist(base('DDD3C0'), cor('EFE8DA'), deg(onda(40), -1, 1.4)); VERDE = material('Marmore da estatua', mist(t, cor('BFB09A'), .4*deg(onda(14), 1, 2.2))*(1+.015*onda(3))[..., None])
gemeo('Teseu', 1, 33, True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'teseion.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
