"""Fonte Clepsidra (prancha C04): paredão de rocha, nicho em arco, bica simples de pedra, tanque de 2,70 x 1,35, pátio de lajes de 6,60 x 4,30 e muros baixos.
Unidade = 1 u do jogo; Z para cima; X = leste, Y = norte (a entrada); origem = (14,4; 54,6) no chão. Usa os materiais, blocos e rochas de gerar_calirroe.py.
  blender.exe -b --factory-startup --python fonte/gerar_clepsidra.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); CAL = AQUI.parents[2]/'calirroe/fonte/gerar_calirroe.py'; _t = CAL.read_text(encoding='utf-8').replace('8D857B', '9A8C78').replace('A89F92', 'B8A98F').replace('6F6962', '7E705E').replace('55504A', '5E5345')   # rocha mais quente, para casar com a encosta
exec(compile(_t.split('for i, a in enumerate(((-3.1')[0].replace("BUSCA", ""), str(AQUI), 'exec'))
exec(_t[_t.index('def fiada('):_t.index('P0, P1 = ')])
def _plano(s, P, mat, e=2.0, d=(0, 0)):                                                          # normal pela face inteira: com três pontos em linha a textura saía esticada
    P = [Vector(q) for q in P]; n = sum((a.cross(b) for a, b in zip(P, P[1:]+P[:1])), Vector()); ax = max(range(3), key=lambda a: abs(n[a])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
    s.face(P, [(q[a]/e+d[0], q[b]/e+d[1]) for q in P], mat)
Peca.plano = _plano
rng = np.random.default_rng(77); r = Random(54)
t = mist(base('6F7A45'), cor('98895F'), deg(onda(20), .2, 1.6)); MUSGO = material('Musgo', t*(1+.08*onda(4))[..., None])
# ---- paredão: rochas grandes e angulosas, mais altas atrás (sul), abraçando as pontas dos muros
for i, a in enumerate(((-2.75, -1.75, .9, 1.35, 1.35, 2.1), (2.75, -1.7, .8, 1.4, 1.3, 2.0), (0, -2.75, 2.2, 2.3, 1.3, 2.1), (-1.9, -2.3, 2.6, 1.3, 1.2, 1.5), (1.9, -2.35, 2.5, 1.35, 1.2, 1.6),
     (-4.2, -.75, .7, 1.15, 1.25, 1.55), (4.25, -.7, .6, 1.2, 1.3, 1.45), (-4.3, -2.6, 1.6, 1.5, 1.5, 2.3), (4.4, -2.5, 1.5, 1.6, 1.5, 2.2), (-4.75, .75, .2, .85, .95, .85), (4.75, .85, .15, .8, .95, .75), (-2.9, -3.9, 3.0, 1.9, 1.4, 1.9), (.2, -4.1, 3.6, 2.0, 1.4, 1.7), (3.0, -3.9, 2.8, 1.9, 1.4, 2.0),
     (-4.9, 2.2, .0, .5, .55, .45), (4.85, 2.5, .0, .45, .5, .4), (-4.2, 5.0, .0, .42, .36, .3))): rocha(*a, 140+i)
# ---- nicho em arco: fundo de blocos, ombreiras e aduelas
YF, YB, RI, RE, ZA = .02, -.98, 1.42, 1.80, 1.28                                              # frente, fundo, raio de dentro e de fora, nascença do arco
p.bloco(-1.6, 1.6, YB-.28, YB-.02, -.2, 2.72, r, mat=JUNTA)
for i, (z0, z1) in enumerate(((-.2, .5), (.5, .92), (.92, 1.34), (1.34, 1.76), (1.76, 2.18), (2.18, 2.66))): fiada(-1.5, 1.5, YB-.2, YB, z0, z1, 1 if i % 2 else .6, .55, .95, emx=True, irr=.012)
for s in (-1, 1):
    x0, x1 = sorted((s*RI, s*RE)); p.bloco(min(s*(RI+.03), s*(RE-.03)), max(s*(RI+.03), s*(RE-.03)), YB, YF-.03, -.2, ZA, r, mat=JUNTA)
    for i, (z0, z1) in enumerate(((-.2, .42), (.42, .86), (.86, ZA))):
        w = -.42 if i % 2 else -.58
        p.bloco(x0-(.10 if s < 0 else 0), x1+(.10 if s > 0 else 0), w+.006, YF+r.uniform(0, .02), z0+.006, z1-.006, r, irr=.01); p.bloco(x0, x1, YB, w-.006, z0+.006, z1-.006, r, irr=.01)
def cunha(a0, a1, y0, y1, r0, r1, mat=None, ch=.018):
    d = (r.random(), r.random()); mt = mat or PEDRA; q = lambda R, a, y: (R*math.cos(a), y, ZA+R*math.sin(a))
    F = [q(r0, a0, y1), q(r0, a1, y1), q(r1, a1, y1), q(r1, a0, y1)]; B = [q(r0, a0, y0), q(r0, a1, y0), q(r1, a1, y0), q(r1, a0, y0)]; m = Vector([sum(v[i] for v in F)/4 for i in range(3)])
    f = [tuple(Vector(v)+(m-Vector(v)).normalized()*ch*1.4+Vector((0, ch, 0))) for v in F]
    def vira(P):                                                                              # normal para fora do bloco
        P = [Vector(v) for v in P]; c0 = sum(P, Vector())/len(P); g = (Vector(m)+Vector((0, (y0-y1)/2, 0))); n = (P[1]-P[0]).cross(P[2]-P[0]); return P if n.dot(c0-g) > 0 else P[::-1]
    p.plano(vira(f), mt, 2, d); [p.plano(vira([F[i], F[(i+1) % 4], f[(i+1) % 4], f[i]]), mt, 2, d) for i in range(4)]; [p.plano(vira([F[i], F[(i+1) % 4], B[(i+1) % 4], B[i]]), mt, 2, d) for i in range(4)]
NA = 11
for i in range(NA): a0, a1 = math.pi*i/NA+.012, math.pi*(i+1)/NA-.012; cunha(a0, a1, -.46, YF+.05+r.uniform(0, .02), RI, RE+r.uniform(-.02, .05)); cunha(a0-.01, a1+.01, YB, -.47, RI+.02, RE-.04)
# lascas de rocha que fecham os cantos entre o arco e o paredão
for i, a in enumerate(((-1.95, -.62, 2.55, .62, .5, .75), (1.95, -.62, 2.5, .66, .5, .78), (0, -.9, 3.35, 1.3, .55, .62), (-2.25, -.55, 1.2, .55, .5, 1.25), (2.25, -.55, 1.15, .55, .5, 1.2))): rocha(*a, 170+i)
# ---- tanque de blocos com borda (2,70 x 1,35 por fora; altura .60)
X, Y0, Y1 = 1.35, YB+.02, .42
p.plano([(-1.2, Y0, .06), (1.2, Y0, .06), (1.2, .25, .06), (-1.2, .25, .06)], JUNTA)
for i, (z0, z1) in enumerate(((-.2, .22), (.22, .49))):
    fiada(-X, X, .20, Y1, z0, z1, 1 if i else .6, .5, .85, emx=True)
    for s in (-1, 1): a, b = sorted((s*X, s*(X-.22))); fiada(a, b, Y0, .2, z0, z1, .8 if i else 1, .45, .7)
fiada(-X-.06, X+.06, .13, Y1+.07, .49, .61, .8, .7, 1.0, emx=True)
for s in (-1, 1): a, b = sorted((s*(X+.06), s*(X-.27))); fiada(a, b, Y0, .125, .49, .61, 1, .5, .8)
# ---- bica: bloco simples de pedra com o canal por baixo
p.bloco(-.24, .24, YB-.05, YB+.12, 1.36, 1.86, r, .025); p.bloco(-.17, .17, YB+.10, YB+.52, 1.46, 1.74, r, .03); p.bloco(-.075, .075, YB+.36, YB+.535, 1.44, 1.53, r, .004, JUNTA)
# ---- muros baixos do pátio: laterais, frente com abertura de 2,70, pilares com capa e quinas
H0 = 1.0; fi = ((-.2, .27), (.27, .63), (.63, H0))
def trecho(a, b, fixo, emx):
    q0, q1 = fixo
    if emx: p.bloco(a+.02, b-.02, q0+.04, q1-.04, -.2, H0-.01, r, mat=JUNTA)
    else: p.bloco(q0+.04, q1-.04, a+.02, b-.02, -.2, H0-.01, r, mat=JUNTA)
    for i, (z0, z1) in enumerate(fi): fiada(a, b, q0, q1, z0, z1, 1 if i % 2 else .55, .45, .85, True, .012) if emx else fiada(q0, q1, a, b, z0, z1, 1 if i % 2 else .55, .45, .85, False, .012)
    fiada(a, b, q0-.05, q1+.05, H0, H0+.15, .8, .6, 1.0, True, .008) if emx else fiada(q0-.05, q1+.05, a, b, H0, H0+.15, .8, .6, 1.0, False, .008)
for s in (-1, 1):
    a, b = sorted((s*3.3, s*2.92)); trecho(-.2, 3.9, (a, b), False); a, b = sorted((s*1.8, s*2.88)); trecho(a, b, (3.92, 4.3), True)
    for cx, la, hh in ((s*1.58, .24, 1.34), (s*3.1, .25, 1.22)):                                   # pilar da entrada e quina
        for i, (z0, z1) in enumerate(((-.2, .36), (.36, .84), (.84, hh))): p.bloco(cx-la+r.uniform(0, .015), cx+la-r.uniform(0, .015), 4.1-la-.02, 4.1+la, z0+.005, z1-.005, r, irr=.01)
        p.bloco(cx-la-.05, cx+la+.05, 4.1-la-.07, 4.1+la+.05, hh, hh+.17, r, .03)
# ressalto baixo junto à rocha, do lado leste, onde se pousam vasos (como na prancha)
fiada(2.0, 2.9, .0, .5, -.2, .42, .8, .4, .6, True, .015); fiada(1.95, 2.92, -.05, .56, .42, .56, .8, .4, .7, True, .01)
# ---- lajes irregulares: malha torta, sem linhas retas
p.plano([(-2.95, .1, .035), (2.95, .1, .035), (2.95, 4.0, .035), (-2.95, 4.0, .035)], JUNTA); p.plano([(-1.35, 3.95, .035), (1.35, 3.95, .035), (1.35, 4.75, .02), (-1.35, 4.75, .02)], JUNTA)
def laje(q, z=.075):
    m = [sum(a[i] for a in q)/len(q) for i in (0, 1)]; d = (r.random(), r.random()); z += r.uniform(-.008, .008); f = lambda k, h: [(m[0]+(a-m[0])*k, m[1]+(b-m[1])*k, h) for a, b in q]
    A0, A1, A2 = f(.965, .02), f(.955, z-.015), f(.90, z); p.plano(A2, PEDRA, 2, d); n = len(q)
    for P, T in ((A0, A1), (A1, A2)): [p.plano([P[i], P[(i+1) % n], T[(i+1) % n], T[i]], PEDRA, 2, d) for i in range(n)]
def malha(x0, x1, y0, y1, nx, ny, solto=0):
    for j in range(ny):
        ya, yb = y0+(y1-y0)*j/ny, y0+(y1-y0)*(j+1)/ny; onda_ = lambda x, k: (0 if k in (0, ny) else .11*math.sin(x*2.9+k*2.1)+.06*math.sin(x*6.3+k))
        xs = [x0]
        while xs[-1] < x1-.01: w = (x1-x0)/nx*r.uniform(.65, 1.4); xs.append(x1 if x1-xs[-1]-w < .35 else xs[-1]+w)
        t = [r.uniform(-.12, .12) if 0 < i < len(xs)-1 else 0 for i in range(len(xs))]
        for i in range(len(xs)-1):
            if r.random() < solto: continue
            a, b, m = xs[i], xs[i+1], (xs[i]+xs[i+1])/2; laje([(a-t[i], ya+onda_(a-t[i], j)), (m, ya+onda_(m, j)), (b-t[i+1], ya+onda_(b-t[i+1], j)), (b+t[i+1], yb+onda_(b+t[i+1], j+1)), (m, yb+onda_(m, j+1)), (a+t[i], yb+onda_(a+t[i], j+1))])
malha(-2.9, 2.9, .45, 3.92, 7, 6); malha(-1.32, 1.32, 3.94, 4.85, 3, 2)
# ---- plantas: moitas de folhas largas nas juntas da rocha e no pé dos muros, musgo no fundo do nicho
def moita(x, y, z, R, n, der=(0, 0)):
    for i in range(n):
        a = i*2.39996+r.uniform(-.2, .2); e = r.uniform(.25, 1.25); L = R*r.uniform(.7, 1.1); d = Vector((math.cos(a)*math.cos(e)+der[0], math.sin(a)*math.cos(e)+der[1], math.sin(e))).normalized(); l = d.cross(Vector((0, 0, 1))).normalized()*L*.20
        b = Vector((x, y, z)); m = b+d*L*.55+Vector((0, 0, .04*L)); f = b+d*L; u = r.choice((0, 1, 1, 2))*.25+r.uniform(.04, .16); mm = m+l.cross(d).normalized()*L*.05
        for s in (-1, 1): P = [b, m+l*s, f, mm]; p.face(P if s < 0 else P[::-1], [(u, .12), (u+.02, .5), (u, .97), (u, .5)], FOLHA)
for q in ((-1.75, .12, .98, .5, 24, (0, .5)), (1.8, .1, 1.05, .52, 26, (0, .5)), (-2.5, -.2, 2.3, .6, 28, (0, .6)), (2.45, -.25, 2.3, .62, 28, (0, .6)), (-.9, -.35, 3.35, .5, 22, (0, .7)), (1.1, -.35, 3.3, .46, 20, (0, .7)), (3.6, .55, 1.1, .5, 22, (0, .4)), (-3.65, .5, 1.25, .52, 24, (0, .4)),
          (-2.6, 4.42, 0, .42, 18, (0, .3)), (2.35, 4.42, 0, .4, 18, (0, .3)), (3.5, 3.0, 0, .42, 18, (.3, 0)), (-3.52, 2.2, 0, .44, 18, (-.3, 0)), (-3.5, 3.6, 0, .36, 15, (-.3, 0)), (3.55, 1.6, 0, .5, 20, (.3, 0)), (2.6, .62, .05, .3, 14, (0, .2)), (-2.7, .55, .05, .42, 18, (.2, .2)), (-1.62, .55, .05, .26, 12, (0, .3)), (1.2, YB+.14, .62, .3, 14, (0, .5)), (-1.15, YB+.14, .62, .34, 16, (0, .5))): moita(*q)
for i in range(90):                                                                            # musgo e fios de água escorrida em volta da bica
    x = r.gauss(0, .55); z = r.uniform(.6, 1.5) if abs(x) > .16 else r.uniform(.6, 1.2); s = r.uniform(.02, .065); n = 7; rr = [s*r.uniform(.7, 1.2) for _ in range(n)]
    if abs(x) < 1.25: p.plano([(x-rr[k]*math.cos(6.283*k/n), YB+.022, z+rr[k]*1.5*math.sin(6.283*k/n)) for k in range(n)], MUSGO, .8, (r.random(), r.random()))
p.objeto('Clepsidra')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(SAIDA/'clepsidra.glb'), export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
