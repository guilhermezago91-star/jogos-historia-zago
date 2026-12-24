"""Sítio de família (casa 12 x 10, poço, horta, videiras, cevada e carroça). Pranchas: docs/referencia/campo/AGR-14, AGR-08, AGR-10 e AGR-06.
Planta espelhada: o depósito fica do lado da estrada (oeste, -X). Usa, sem editar, as peças de gerar_cantaria_e_eira.py. Frente em -Y (sul), base em 0, pivô no centro da casa.
  blender.exe -b --factory-startup --python fonte/gerar_sitio.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); EIR = AQUI.parents[3]/'lote-01-cantaria-e-eira/blender/fonte/gerar_cantaria_e_eira.py'
exec(compile(EIR.read_text(encoding='utf-8').split('PR.nova_base()')[0], str(EIR), 'exec'))
CORES.update(rio='4F7F86', solo='6B4A30', alface='86AE45', alface2='A6C65E', couve='5F8A68', couve2='7FA581', alho='4F8447', flor='8A6FA8', brasa='D9641E', cinza='6B645C', trilha='B4925C')

def placa_y(p, y0, y1, pts, cor):
    """Placa vertical entre y0 e y1 com o contorno (x, z) dado."""
    n = len(pts); p.adicionar(([(x, y, z) for y in (y0, y1) for x, z in pts], [tuple(range(n)), tuple(range(n, 2*n))[::-1]]+[(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)]), cor)

def cama(o, x, y, rz=0, manta='vermelho'):
    o.em(x, y, .03, rz); w, d, h = 1.85, .82, .46
    for sx in (-1, 1):
        for sy in (-1, 1): o.caixa((sx*(w/2-.05), sy*(d/2-.05), (h+(.22 if sx < 0 else .06))/2), (.09, .09, h+(.22 if sx < 0 else .06)), 'madeira2')
        o.caixa((0, sx*(d/2-.05), h-.10), (w-.14, .06, .10), 'madeira'); o.caixa((sx*(w/2-.05), 0, h-.10), (.06, d-.14, .10), 'madeira')
    o.caixa((-w/2+.05, 0, h+.10), (.05, d-.14, .12), 'madeira'); o.bruto((0, 0, h), (w-.10, d-.06, .13), 'linho', jit=.010, cortes=3); o.bruto((.28, 0, h+.055), (1.12, d+.02, .06), manta, jit=.012, cortes=3); o.bruto((-w/2+.24, 0, h+.12), (.32, d-.24, .13), 'la', jit=.012)

def arca(o, x, y, rz=0):
    o.em(x, y, .03, rz); o.caixa((0, 0, .27), (.95, .46, .42), 'tabua2'); o.caixa((0, 0, .51), (1.02, .52, .07), 'madeira')
    for s in (-1, 1): o.caixa((s*.42, 0, .25), (.09, .50, .50), 'madeira2')

def banco(o, x, y, rz=0, w=1.2):
    o.em(x, y, .03, rz); tabua(o, (0, 0, .42), (w, .30, .06), 'tabua')
    for s in (-1, 1): tabua(o, (s*(w/2-.16), 0, .20), (.07, .26, .40), 'madeira2')

def arado(o, x, y, rz=0):
    """Arado de madeira: timão curvo, dente com ponta de ferro e rabiça."""
    o.em(x, y, .03, rz); o.tubo([(-.35, 0, .07), (.55, 0, .07)], .055, 'madeira', 6, .04); o.torno([(0, 0)], 3, 'ferro') if 0 else o.tubo([(.52, 0, .07), (.80, 0, .035)], .045, 'ferro', 5, .008)
    o.tubo([(-.10, 0, .10), (.10, 0, .42), (.55, 0, .62), (1.25, 0, .60), (2.05, 0, .52)], .045, 'madeira2', 6, .034); o.tubo([(-.30, 0, .08), (-.48, 0, .50), (-.62, 0, .92)], .036, 'madeira', 6, .026); o.tubo([(-.60, -.14, .88), (-.62, .14, .90)], .024, 'madeira2', 5)

def moinho(c, x, y):
    """Mó de vaivém (moinho de Olinto): pedra de baixo sobre bancada; a de cima, com fenda e alavanca, vai na mão de quem mói."""
    o = Obj(21); o.em(x, y, .03); [o.bruto((0, s*.42, .33), (.72, .26, .66), 'pedra', jit=.014) for s in (-1, 1)]; o.bruto((0, 0, .70), (.86, 1.22, .10), 'pedra2', jit=.008, cortes=3); o.bruto((0, 0, .80), (.66, .78, .10), 'cinza', jit=.005, cortes=3)
    for s in (-1, 1): o.torno([(0, 0)], 3, 'grao') if 0 else o.poli([(.40*cos(t)*.8, s*.50+.10*sin(t), .757) for t in [q*pi/5 for q in range(10)]], 'grao')
    o.caixa((-.62, .0, .86), (.09, .12, 1.66), 'madeira2'); o.objeto('Mó: bancada e pedra de baixo', c['obj'])
    o = Obj(22); t, a, b = .52, .40, .10       # origem no centro da pedra de cima; alavanca presa atrás, em -X
    for u, w in ((-1, 0), (1, 0)): o.bruto((u*.17, 0, 0), (.17, a, .15), 'pedra', jit=.005)
    for v in (-1, 1): o.bruto((0, v*.145, 0), (.20, .11, .15), 'pedra', jit=.005)
    o.tubo([(-.60, 0, .11), (.72, 0, .11)], .030, 'madeira', 6); o.objeto('Mó de cima', c['mo'])

def anel_pedra(o, R0, R1, fiadas, hf, rng, n=15):
    for f in range(fiadas):
        k = f*.21; topo = f == fiadas-1
        for i in range(n):
            a0, a1 = 2*pi*(i+.02)/n+k, 2*pi*(i+.98)/n+k; z0, z1 = f*hf+.004, (f+1)*hf-.008+(rng.uniform(-.01, .02) if topo else 0); r = R1+(.035 if topo else rng.uniform(-.02, .025)); j = rng.uniform(0, .02)
            vs = [(q*cos(a), q*sin(a), z) for z, d in ((z0, 0), (z1, .012)) for q, a in ((R0, a0+d), (r-j, a0+d), (r-j, a1-d), (R0, a1-d))]
            o.add(vs, A.BOX_FACES, rng.choice(['pedra', 'pedra2', 'pedra2', 'bloco2']))

def alface(o, x, y, z, s, g, cel=('alface', 'alface2'), n=8):
    """Roseta de folhas, para alface e repolho."""
    r0 = g.uniform(0, 6)
    for k, (R, h, m) in enumerate(((s, .30*s, n), (s*.62, .72*s, n-3))):
        for i in range(m):
            a = r0+k*.4+2*pi*i/m; c, q = cos(a), sin(a); w = R*.46; o.em(x, y, z)
            o.add([(0, 0, .02), (c*R*.55-q*w, q*R*.55+c*w, h*.6), (c*R, q*R, h), (c*R*.55+q*w, q*R*.55-c*w, h*.6)], [(0, 1, 2, 3)], cel[k])
    o.em(x, y, z); o.torno([(s*.30, .10*s), (s*.34, .45*s), (0, .78*s)], 6, cel[1])

def touceira(o, x, y, z, h, g, cel='alho', n=6, abre=.10, w=.018):
    o.em()
    for i in range(n):
        a = g.uniform(0, 2*pi); b = g.uniform(.3, 1)*abre; hh = h*g.uniform(.75, 1); c, q = cos(a), sin(a); o.poli([(x-q*w, y+c*w, z), (x+q*w, y-c*w, z), (x+c*b*.6+q*w*.7, y+q*b*.6-c*w*.7, z+hh*.62), (x+c*b*1.5, y+q*b*1.5, z+hh)], cel)

def faveira(o, x, y, z, h, g):
    for s in (-1, 1): o.em(); o.tubo([(x+s*.16, y, z), (x, y, z+h)], .013, 'madeira', 3)
    folhagem(o, [(x+g.uniform(-.1, .1)*(1-k/7), y, z+h*(k+.6)/7) for k in range(7)], int(g.random()*999), 16, (.05, .05, .05), (.07, .12))

def videira(o, x, y, g):
    h = g.uniform(1.15, 1.35); o.em(); o.tubo([(x+.06, y, 0), (x+.06, y+.01, h+.12)], .022, 'madeira2', 4, .016)
    o.tubo([(x-.05, y, 0), (x-.01, y+.04, .28), (x-.05, y, .58), (x+.02, y, .82)], .042, 'madeira2', 5, .026)
    for s in (-1, 1): o.tubo([(x, y, .72), (x+s*.26, y+.03, .92), (x+s*.48, y, 1.02)], .016, 'madeira2', 3, .008)
    folhagem(o, [(x+u*.46, y, .80+.28*(1-abs(u))+v*.18) for u in (-1, -.6, -.2, .2, .6, 1) for v in (0, 1)], int(g.random()*9999), 26, (.09, .13, .08), (.13, .21))

def cevada(o, x, y, g):
    """Touceira de cevada madura: talos finos, espiga que pende para um lado."""
    v = g.uniform(-.4, .4)
    for i in range(6):
        a = g.uniform(0, 2*pi); q = g.uniform(.02, .15); px, py = x+q*cos(a), y+q*sin(a); h = g.uniform(.74, .98); dx, dy = .16*cos(v)+g.uniform(-.05, .05), .16*sin(v)+g.uniform(-.05, .05); w = .013; o.em()
        t = (-sin(a)*w, cos(a)*w); o.poli([(px-t[0], py-t[1], 0), (px+t[0], py+t[1], 0), (px+dx*.5+t[0]*.7, py+dy*.5+t[1]*.7, h), (px+dx*.5-t[0]*.7, py+dy*.5-t[1]*.7, h)], 'palha' if i % 3 else 'palha2')
        t = (t[0]*2.6, t[1]*2.6); o.poli([(px+dx*.45-t[0], py+dy*.45-t[1], h-.04), (px+dx*.45+t[0], py+dy*.45+t[1], h-.04), (px+dx*1.15, py+dy*1.15, h+.17)], 'grao')

def hamaxa(c):
    """Carroça grega de duas rodas, com lança e canga para dois animais. Frente em -Y; rodas à parte, para girar."""
    o = Obj(90); L, W, z = 1.75, 1.02, .66
    for i in range(5): tabua(o, (-W/2+.1+.205*i, 0, z), (.195, L, .05), 'tabua' if i % 2 else 'tabua2')
    for s in (-1, 1):
        o.tubo([(s*(W/2-.05), L/2, z-.07), (s*(W/2-.05), -L/2, z-.07)], .045, 'madeira', 6)
        for y in (-.78, 0, .78): o.caixa((s*W/2, y, z+.19), (.06, .07, .46), 'madeira')
        for w in (.13, .30, .41): tabua(o, (s*(W/2-.045), 0, z+w), (.035, L, .11), 'tabua')
    for y in (-L/2+.02, L/2-.02):
        for w in (.13, .30): tabua(o, (0, y, z+w), (W-.08, .035, .12), 'tabua')
    o.tubo([(-W/2-.3, .08, .55), (W/2+.3, .08, .55)], .045, 'madeira2', 6); o.tubo([(0, .55, z-.08), (0, -.9, z-.08), (0, -1.6, .82), (0, -2.86, 1.06)], .048, 'madeira2', 6, .036)
    o.tubo([(-.74, -2.62, 1.06), (-.45, -2.62, 1.15), (-.16, -2.62, 1.07), (.16, -2.62, 1.07), (.45, -2.62, 1.15), (.74, -2.62, 1.06)], .042, 'madeira', 6)
    for s in (-1, 1):
        for q in (-1, 1): o.tubo([(s*.45+q*.13, -2.62, 1.12), (s*.45+q*.155, -2.60, .82), (s*.45, -2.58, .66)], .014, 'corda', 4)
    o.tubo([(-.07, -2.62, 1.10), (.07, -2.62, 1.02)], .06, 'corda', 6); o.objeto('Carroça', c['carro'])
    o = Obj(91); o.em(0, 0, -.55); roda(o, 0, 0); o.objeto('Roda', c['roda'])
    o = Obj(92); g = Random(6)
    for i, (x, y) in enumerate(((-.30, .62), (.0, .66), (.30, .61), (-.30, .28), (.02, .30), (.31, .27))): o.em(x, y, z+.03, i, g.uniform(-.05, .05), g.uniform(-.05, .05), .92); anfora(o)
    for i, (x, y, k, rz) in enumerate(((-.22, -.42, 0, 1.5), (.23, -.40, 0, 1.6), (0, -.44, .25, 0))): saco(o, x, y, z+.03+k, rz, (.60, .40, .27), 'saco' if i % 2 else 'saco2')
    o.em(); o.tubo([(-.46, .14, z+.45), (0, .14, z+.60), (.46, .14, z+.45)], .012, 'corda', 4); o.objeto('Carga da carroça', c['carga'])

def sitio():
    c = cena('sitio'); r = Random(29); A.ESTILO.clear(); col = c['col']; k = E/2; m = .42; e = m/2; nat, esc = 'Madeira natural', 'Madeira escurecida'; S = .55
    for n, q in (('horta', 'Horta'), ('campo', 'Campo'), ('mo', 'Moenda-mao'), ('hid', 'Hidria-mao'), ('sac', 'Saco-mao'), ('carro', 'Carroca-mao'), ('roda', 'Roda-mao'), ('carga', 'Carga-mao')): c[n] = A.colecao(q, col)
    A.bloco(c['alv'], 'Chão da casa e do pátio', -5.92, -4.92, 0, 5.92, 4.92, .03, 'Piso de terra')
    xd, xq, xa, yn = -2.6, .9, 2.6, 1.6                                   # depósito | cozinha | quarto do fundo; ala leste; frente do corpo do fundo
    H, HD, HM, sb, sd = 2.5, 2.3, 2.15, .95, .85; J = lambda s, w=.5: (s, w, 1.45, 2.0, 'janela'); P = lambda s, w=1.4: (s, w, 0, 2.1, 'vao')
    kw = dict(soco=S)
    muro(c, 'Fundo · quarto e cozinha', (6, 5-k), (xd, 5-k), H, [J(1.9), J(6.6)], COR, r, **kw); muro(c, 'Fundo · depósito', (xd, 5-k), (-6, 5-k), HD, [J(1.7)], COR, r, **kw)
    muro(c, 'Leste', (6-k, -5), (6-k, 5-E), H, [J(2.4), J(8.2)], COR, r, **kw); muro(c, 'Ala · frente', (xa, -5+k), (6-E, -5+k), H, [J(1.7)], COR, r, **kw)
    muro(c, 'Ala · pátio', (xa+k, yn), (xa+k, -5+E), H, [P(3.4)], COR, r, **kw); muro(c, 'Quarto do fundo · pátio', (xq, yn+k), (xa+E, yn+k), H, [P(.95, 1.35)], COR, r, **kw)
    muro(c, 'Entre os quartos', (xa+E, yn+k), (6-E, yn+k), H, [], COR, r, pedra=False)
    muro(c, 'Cozinha · quarto', (xq+k, yn+E), (xq+k, 5-E), H, [], COR, r, pedra=False); muro(c, 'Depósito · cozinha', (xd+k, yn), (xd+k, 5-E), H, [], COR, r, pedra=False)
    muro(c, 'Depósito · oeste', (-6+k, 5), (-6+k, yn), HD, [P(1.8)], COR, r, **kw); muro(c, 'Depósito · moagem', (-6+E, yn+k), (xd, yn+k), HD, [P(1.6-E)], COR, r, pedra=False)
    muro(c, 'Moagem · oeste', (-6+k, yn), (-6+k, -1.4), HM, [], COR, r, **kw); muro(c, 'Moagem · curral', (-6+E, -1.4+k), (-3.2, -1.4+k), HM, [], COR, r, pedra=False)
    p = A.Pecas(); yc = (yn+5)/2; ga = [(yn, H-.01), (5, H-.01), (5, H), (yc, H+sb), (yn, H)]
    empena(p, 6-E, 6, ga, COR); empena(p, xq, xq+E, ga, COR); empena(p, xd, xd+E, ga, COR); empena(p, -6, -6+E, [(yn, HD-.01), (5, HD-.01), (5, HD), (yc, HD+sd), (yn, HD)], COR); xc = (xa+6)/2
    placa_y(p, -5, -5+E, [(xa, H-.01), (6, H-.01), (6, H), (xc, H+sb), (xa, H)], COR)
    zs = lambda x: HM+.60*(x+6)/2.9
    placa_y(p, -1.4, -1.4+E, [(-6, HM-.01), (-3.2, HM-.01), (-3.2, zs(-3.2)-.05), (-6, HM)], COR); placa_y(p, yn-.02, yn+.10, [(-6, HM), (-3.3, HM), (-3.3, zs(-3.3)-.06), (-6, HM+.01)], COR); p.objeto('Empenas', c['alv'])
    # telhados: corpo do fundo, ala leste em ângulo reto, depósito mais baixo, moagem de uma água e curral de palha
    T = dict(passo=.38, seg=.6, caibro=.7, cheio=True); L = yc-yn
    agua(c, 'Telhado do fundo · sul', (xd, yn), (xa, yn), L, H, sb, r, beiral=.36, lat=.0, **T); agua(c, 'Telhado do fundo · sul sobre a ala', (xa, yn), (6, yn), L, H, sb, r, beiral=0, lat=.0, **T); agua(c, 'Telhado do fundo · norte', (6, 5), (xd, 5), L, H, sb, r, beiral=.30, lat=.14, cume=False, **T)
    agua(c, 'Telhado da ala · oeste', (xa, yc), (xa, -5), xc-xa, H, sb, r, beiral=.0 if 0 else .02, lat=.0, **T); agua(c, 'Telhado da ala · beiral do pátio', (xa-.34, yn-.34), (xa-.34, -5), .36, H-.34*sb/L, .36*sb/L, r, beiral=.0, lat=.14, cume=False, passo=.38, seg=.6, caibro=0)
    agua(c, 'Telhado da ala · leste', (6, -5), (6, yn), 6-xc, H, sb, r, beiral=.30, lat=.14, cume=False, **T); agua(c, 'Telhado da ala · leste, encontro', (6, yn), (6, yc), 6-xc, H, sb, r, beiral=0, lat=0, cume=False, **T)
    agua(c, 'Telhado do depósito · sul', (-6, yn), (xd, yn), L, HD, sd, r, beiral=.03, lat=.0, **T); agua(c, 'Telhado do depósito · norte', (xd, 5), (-6, 5), L, HD, sd, r, beiral=.30, lat=.0, cume=False, **T); agua(c, 'Beirada do depósito', (-6.16, yn), (-6.0, yn), L, HD, sd, r, beiral=.0, lat=.0, passo=.2, seg=.6, caibro=0, cume=False)
    agua(c, 'Telhado da moagem', (-6, yn), (-6, -1.4), 2.9, HM, .60, r, beiral=.30, lat=.10, cume=False, **T)
    p = A.Pecas()                                                          # forro dos quartos, verga da cozinha e madeiras da moagem
    for x0, x1, y0, y1 in ((xa+E, 6-E, -5+E, yn), (xq+E, 6-E, yn+E, 5-E)):
        n = round((x1-x0)/.32); [p.caixa(x0+(x1-x0)*i/n+.004, y0, 2.44, x0+(x1-x0)*(i+1)/n-.004, y1, 2.47, nat) for i in range(n)]; n = round((y1-y0)/.8); [p.caixa(x0, y0+(y1-y0)*(i+.5)/n-.05, 2.33, x1, y0+(y1-y0)*(i+.5)/n+.05, 2.44, esc) for i in range(n)]
    p.caixa(xd+E-.05, yn+.02, 2.20, xq+.05, yn+E-.02, 2.40, esc); p.caixa(xd+E, yn, 2.40, xq, yn+E, H, COR)
    for x in (xd+E+.08, xq-.08): p.caixa(x-.08, yn+.03, .03, x+.08, yn+E-.03, 2.20, nat)
    for y in (-1.26, yn-.12): p.caixa(-3.32, y-.09, .03, -3.14, y+.09, zs(-3.2)-.22, nat); p.caixa(-3.40, y-.17, .03, -3.06, y+.17, .14, 'Calcário claro')
    p.caixa(-3.34, -1.42, zs(-3.2)-.24, -3.12, yn, zs(-3.2)-.09, esc)
    for y, s in ((-1.26, 1), (yn-.12, -1)): viga(p, (-3.23, y+s*.07, zs(-3.2)-.80), (-3.23, y+s*.55, zs(-3.2)-.22), .08, .09, esc)
    # curral: esteios, linhas e palha
    zc = lambda y: 1.98+.30*(y+1.4)/2.0
    for x in (-5.72, -3.05): p.caixa(x-.07, -3.37, 0 if x > -4 else .8, x+.07, -3.23, zc(-3.3)-.05, nat)
    p.caixa(-6.05, -3.36, zc(-3.3)-.08, -2.80, -3.24, zc(-3.3)+.03, esc)
    for x in (-5.7, -4.8, -3.9, -3.05): viga(p, (x, -3.65, zc(-3.65)+.07), (x, -1.38, zc(-1.38)+.07), .07, .08, nat)
    p.objeto('Madeiras', c['alv'])
    g = Random(12); o = Obj(31)
    for i in range(46): x = -6.12+3.4*i/45; q = g.uniform(-.10, .06); o.caixa((x, -2.52+q/2, zc(-2.52)+.145+g.uniform(0, .025)), (.085, 2.34+g.uniform(-.05, .10), .05), g.choice(['junco2', 'palha2', 'canico2', 'junco2']), (math.atan(.15), 0, g.uniform(-.02, .02)))
    for y in (-3.3, -2.5, -1.7): o.tubo([(-6.15, y, zc(y)+.19), (-2.68, y, zc(y)+.19)], .018, 'corda', 4)
    o.objeto('Cobertura de palha', c['cob'])
    # muros baixos, portão e cerca do curral
    pedras(c, 'Curral · oeste', (-6+e, -1.4), (-6+e, -5+m), .86, r, m); pedras(c, 'Curral · frente', (-6, -5+e), (-2.7, -5+e), .86, r, m, (1, 0)); pedras(c, 'Muro do pátio · oeste', (-2.7, -5+e), (-1.17, -5+e), .92, r, m, (0, 1)); pedras(c, 'Muro do pátio · leste', (.37, -5+e), (xa, -5+e), .92, r, m, (1, 0))
    o = Obj(32)
    for y in (-4.52, -3.55, -2.55, -1.55): o.em(-2.90, y); o.tubo([(0, 0, 0), (.01, 0, 1.12)], .055, 'madeira', 6, .046)
    for z in (.32, .62, .94): o.em(); o.tubo([(-2.90, -4.56, z), (-2.90, -3.0, z+.02), (-2.90, -1.45, z)], .036, 'madeira2', 5)
    for s in (-1, 1): o.em(-.40+s*.80, -4.79); o.tubo([(0, 0, 0), (0, 0, 1.28)], .075, 'madeira2', 7, .066)
    o.objeto('Cerca do curral e esteios do portão', c['obj']); folha(c, 'Portão do pátio, aberto', -1.10, -4.50, pi-.05, 1.36, 1.05, -1)
    folha(c, 'Porta do depósito · carga', -5.70, 2.46, -.02 if 0 else -pi/2+.0, .0+.55, 2.0, 1) if 0 else None
    folha(c, 'Porta da carga, aberta', -6.04, 2.46, -pi/2-.12, 1.28, 2.0, -1); folha(c, 'Porta do quarto da frente, aberta', xa+E+.02, -2.52, -pi/2+.10, 1.28, 2.0, 1); folha(c, 'Porta do quarto do fundo, aberta', 1.24, yn+E+.02, pi/2+.0, 1.25, 2.0, 1)
    cocho(c, 'Cocho do curral', -5.35, -4.0, .50, 1.05, .36)
    # soleiras
    lajes(c, 'Soleira da carga', -6.62, 2.5, -6.02, 3.9, 0, r, t=.5, alt=.04); lajes(c, 'Soleira do portão', -1.12, -5.55, .32, -4.62, 0, r, t=.55, alt=.045)
    # cozinha: lareira baixa, panela, banco, prateleira e jarros
    o = Obj(41); hx, hy = .28, 4.10; o.em()
    for i, (x, y, w, d) in enumerate(((hx-.42, hy, .20, 1.10), (hx+.42, hy, .20, 1.10), (hx, hy-.45, .66, .20), (hx, hy+.45, .66, .20))): o.bruto((x, y, .20), (w, d, .36), 'pedra2' if i % 2 else 'pedra', jit=.012)
    o.poli([(hx+u*.36, hy+v*.40, .27) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 'cinza')
    for i in range(5): a = i*1.26; o.tubo([(hx+.05*cos(a), hy+.05*sin(a), .38), (hx+.27*cos(a), hy+.27*sin(a), .30)], .034, 'madeira2', 5)
    for i in range(7): a = i*.9; o.bruto((hx+.12*cos(a), hy+.12*sin(a), .30), (.08, .07, .05), 'brasa', (0, 0, a), .01, 1)
    for s in (-1, 1): o.caixa((hx+s*.28, hy, .46), (.05, .05, .34), 'ferro')
    o.caixa((hx, hy, .63), (.62, .04, .03), 'ferro'); o.em(hx, hy, .645, .3, e=1.0); pote(o, 'barro2', 12); o.objeto('Lareira', c['obj'])
    o = Obj(42); banco(o, -1.55, 4.40, 0, 1.25); o.em(-1.92, 4.42, .48, e=.8); pote(o); o.em(-1.55, 4.40, .48); cesto(o, .15, .16, 10, False); o.em(-1.2, 4.42, .48, e=.7); pote(o, 'barro2')
    o.em(); o.caixa((-1.55, 4.56, 1.62), (1.35, .30, .05), 'tabua')
    for i in range(5): o.em(-2.05+.25*i, 4.55, 1.645, i, e=(.55, .7, .5, .75, .6)[i]); (hidria if i == 3 else pote)(o)
    for s in (-1, 1): o.em(); o.tubo([(-1.55+s*.5, 4.70, 1.30), (-1.55+s*.5, 4.46, 1.59)], .022, 'madeira2', 5)
    o.em(-2.02, 3.55, .03, .4); hidria(o, 10); o.em(-2.0, 3.10, .03, 1.4, e=.9); hidria(o, 10); o.objeto('Louça da cozinha', c['obj'])
    # depósito: talhas grandes, sacos e ânforas
    o = Obj(43)
    for i, x in enumerate((-5.28, -4.52, -3.78)): o.em(x, 4.34, .03, i, e=1.28); talha(o, 'barro' if i != 1 else 'saco2')
    o.em(-5.28, 4.34, 1.16); o.torno([(.24, 0), (.24, .03), (0, .05)], 12, 'tabua'); o.objeto('Talhas do depósito', c['obj'])
    o = Obj(44)
    for i, (x, y, z, rz) in enumerate(((-2.98, 2.18, 0, 1.55), (-2.97, 2.78, 0, 1.6), (-2.98, 2.48, .25, 1.5), (-2.96, 3.36, 0, 1.5))): saco(o, x, y, .03+z, rz, cel='saco' if i % 2 else 'saco2')
    for i, (x, y) in enumerate(((-3.12, 3.92), (-2.80, 3.86), (-3.10, 4.28), (-2.78, 4.22), (-2.94, 4.55))): o.em(x, y, .03, i*1.3, .05, -.04); anfora(o)
    o.objeto('Sacos e ânforas', c['obj'])
    # moagem
    moinho(c, -5.12, .02); o = Obj(45); o.em(-5.42, 1.26, .03, 1); cesto(o, .20, .34, 12, False); o.torno([(.17, .30), (.1, .36), (0, .37)], 10, 'grao'); o.em(-5.42, -.86, .03, 2); cesto(o, .18, .24, 12, False); o.torno([(.15, .20), (.1, .24), (0, .25)], 10, 'la'); saco(o, -3.85, -.82, .03, .1); o.em(-4.55, -.86, .03, 1); talha(o) if 0 else pote(o); o.objeto('Moagem: grão e farinha', c['obj'])
    # quartos: camas, arca, tear e lã
    o = Obj(46); cama(o, 4.70, -4.22); o.objeto('Cama do quarto da frente', c['obj']); o = Obj(47); tear(o, 4.45, 1.02, .03, 0); o.objeto('Tear', c['obj']); o = Obj(48); banco(o, 4.95, .02, .2, .8); o.em(3.62, .05, .03); cesto(o, .20, .24, 12, True); arca(o, 5.42, -2.3, pi/2); o.objeto('Lã, banco e arca', c['obj'])
    o = Obj(49); cama(o, 4.72, 4.22, 0, 'manta'); cama(o, 5.22, 2.86, pi/2, 'pano2') if 0 else arca(o, 2.55, 4.40); o.em(5.35, 2.30, .03, .5); pote(o); o.em(5.0, 2.22, .03, .5, e=.8); pote(o, 'barro2'); o.objeto('Cama, arca e jarros do quarto do fundo', c['obj'])
    # pátio: mesa, arado, talhas, lenha
    o = Obj(50); o.em(-1.95, -3.30, .03, pi/2); mesa(o, 1.25, .62, .72, 4); o.em(-1.95, -3.05, .77, .2); cesto(o, .15, .13, 11, False); o.em(-1.90, -3.62, .77, .2, e=.7); pote(o); banco(o, -1.36, -3.30, pi/2, .95) if 0 else None; o.objeto('Mesa do pátio', c['obj'])
    o = Obj(51); arado(o, .85, -4.05, .50); o.objeto('Arado', c['obj'])
    o = Obj(52); o.em(-2.38, -1.02, .03, .3, e=.95); talha(o); o.em(-2.42, -1.62, .03, 1.2, e=.72); talha(o, 'saco2'); o.em(2.30, -3.3, .03, 1); cesto(o, .20, .34, 12, False)
    for i, h in enumerate((1.75, 1.5, 1.62)): o.em(2.36, -.42-.16*i, .03, 0, 0, .10); o.tubo([(0, 0, 0), (0, 0, h)], .018, 'madeira2', 5); o.caixa((-.02, 0, h), (.04 if i else .20, .16, .05), 'ferro' if i < 2 else 'madeira')
    o.objeto('Talhas, cesto e ferramentas', c['obj'])
    o = Obj(53); g = Random(2)
    for f in range(4):
        for i in range(7-f): o.em(); o.tubo([(6.18+.03+.0, 2.15+f*.07+i*.15, .08+f*.125), (6.72+g.uniform(-.05, .05), 2.15+f*.07+i*.15, .08+f*.125)], .066, g.choice(['madeira', 'madeira2']), 6)
    o.objeto('Lenha', c['obj'])
    # ---- poço, tanque, canal e horta
    wx, wy = 8.6, .7; g = Random(9); o = Obj(60); o.em(wx, wy); anel_pedra(o, .60, .80, 4, .20, g); o.torno([(.60, .80), (.60, .30)], 15, 'cinza'); o.torno([(.60, .46), (0, .46)], 14, 'rio')
    for s in (-1, 1):
        o.caixa((s*.98, 0, 1.2), (.15, .15, 2.4), 'madeira2', jit=.006); o.tubo([(s*.98, 0, 1.75), (s*.52, 0, 2.30)], .042, 'madeira', 5); o.tubo([(s*.98, .72, 0), (s*.98, .05, 1.72)], .05, 'madeira', 5)
        o.tubo([(s*.98-.05, 0, 2.30), (s*.98+.05, 0, 2.52)], .125, 'corda', 8)
    o.tubo([(-1.28, 0, 2.40), (1.28, 0, 2.43)], .088, 'madeira', 8); o.tubo([(-.07, 0, 2.41), (.07, 0, 2.415)], .125, 'corda', 9)
    o.tubo([(0, 0, 2.32), (0, 0, 2.16)], .016, 'corda', 4); o.tubo([(-.045, 0, 2.02), (.045, 0, 2.02)], .16, 'tabua2', 14); o.tubo([(-.06, 0, 2.02), (.06, 0, 2.02)], .03, 'ferro', 6)
    o.tubo([(0, .16, 2.02), (0, .15, 1.42)], .014, 'corda', 4); o.tubo([(0, -.16, 2.02), (0, -.45, 1.35), (.03, -.80, .86), (.08, -.92, .40), (.16, -1.0, .03)], .014, 'corda', 4)
    o.tubo([(.16+.17*cos(t)-.17, -1.05+.17*sin(t), .03+.006*i) for i, t in enumerate([j*1.05 for j in range(9)])], .015, 'corda', 4)
    o.em(wx, wy+.15, .90, .4); hidria(o, 10); o.em(wx-1.18, wy-.62, 0, .5, e=.82); talha(o); o.em(); o.bruto((wx-.1, wy-1.35, .08), (.85, .48, .16), 'pedra2', (0, 0, .15), .02); o.objeto('Poço com roldana', c['horta'])
    o = Obj(61); tx = 10.72
    for x, y, w, d in ((tx-.62, wy, .20, .96), (tx+.62, wy+.32, .20, .32), (tx+.62, wy-.32, .20, .32), (tx, wy+.40, 1.06, .18), (tx, wy-.40, 1.06, .18)): o.bruto((x, y, .20), (w, d, .40), 'pedra' if w > d else 'pedra2', jit=.012)
    o.poli([(tx+u*.53, wy+v*.32, .30) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 'rio'); o.bruto((tx-1.12, wy, .56), (.86, .20, .08), 'madeira2', (0, .10, 0), .006); o.objeto('Tanque', c['horta'])
    o = Obj(62); hx0, hx1, hy0, hy1, xm = 11.95, 16.3, -3.55, 4.45, 14.1
    def canal(a, b):
        (ax, ay), (bx, by) = a, b; l = math.hypot(bx-ax, by-ay); u, v = (bx-ax)/l, (by-ay)/l; n = max(1, round(l/.42)); o.em()
        for i in range(n):
            s0, s1 = l*i/n, l*(i+1)/n; o.poli([(ax+u*s-v*q, ay+v*s+u*q, .045) for s, q in ((s0, -.17), (s1, -.17), (s1, .17), (s0, .17))], 'rio')
            for q in (-1, 1): s = (s0+s1)/2; o.bruto((ax+u*s-v*q*.21, ay+v*s+u*q*.21, .05), (abs(u)*(s1-s0-.02)+abs(v)*.10, abs(v)*(s1-s0-.02)+abs(u)*.10, .13), g.choice(['pedra', 'pedra2']), jit=.010, cortes=1)
    canal((tx+.60, wy), (xm-.17, wy)); canal((xm, hy0+.55), (xm, hy1-.55)); o.objeto('Canal', c['horta'])
    o = Obj(63); o2 = Obj(64); B = []
    for x0, x1 in ((12.25, 13.80), (14.42, 15.98)):
        for y0, y1 in ((-3.15, -1.45), (-1.25, .38), (1.02, 2.62), (2.82, 4.05)): B.append((x0, x1, y0, y1))
    for i, (x0, x1, y0, y1) in enumerate(B):
        o.em(); o.add([(x, y, 0) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]+[(x, y, .17) for x, y in ((x0+.08, y0+.08), (x1-.08, y0+.08), (x1-.08, y1-.08), (x0+.08, y1-.08))], A.BOX_FACES, 'solo')
        tipo = ('alface', 'alho', 'couve', 'fava', 'alho', 'ervas', 'alface', 'couve')[i]; passo = dict(alface=.42, couve=.48, alho=.21, fava=.46, ervas=.34)[tipo]; nx, ny = max(2, int((x1-x0-.2)/passo)), max(2, int((y1-y0-.2)/passo))
        for a in range(nx):
            for b in range(ny):
                x, y = x0+.1+(x1-x0-.2)*(a+.5)/nx+g.uniform(-.03, .03), y0+.1+(y1-y0-.2)*(b+.5)/ny+g.uniform(-.03, .03)
                if tipo == 'alface': alface(o2, x, y, .165, g.uniform(.17, .22), g)
                elif tipo == 'couve': alface(o2, x, y, .165, g.uniform(.20, .26), g, ('couve', 'couve2'), 7)
                elif tipo == 'alho': touceira(o2, x, y, .165, .40, g, 'alho', 5)
                elif tipo == 'fava': faveira(o2, x, y, .165, g.uniform(1.0, 1.25), g)
                else: touceira(o2, x, y, .165, .34, g, 'couve', 7, .13); touceira(o2, x, y, .28, .20, g, 'flor', 3, .08, .014)
    o.objeto('Canteiros', c['horta']); o2.objeto('Plantas da horta', c['horta'])
    m2 = .34; f = m2/2
    pedras(c, 'Muro da horta · norte', (hx1, hy1), (hx0, hy1), .52, r, m2, (1, 1)); pedras(c, 'Muro da horta · leste', (hx1-f, hy0+f), (hx1-f, hy1-f), .52, r, m2); pedras(c, 'Muro da horta · sul', (hx0, hy0), (hx1, hy0), .52, r, m2, (1, 1))
    o = Obj(65)                                                            # cerca leve de varas do lado do poço, com passagem para o canal
    for y0, y1 in ((hy0+.2, wy-.55), (wy+.55, hy1-.2)):
        n = round((y1-y0)/.5); Y = [y0+(y1-y0)*i/n for i in range(n+1)]; o.em()
        for y in Y: o.tubo([(hx0, y, 0), (hx0+g.uniform(-.03, .03), y, .86)], .030, 'madeira', 5, .022)
        for j, z in enumerate((.16, .30, .44, .58, .72)): o.tubo([(hx0+(.045 if (i+j) % 2 else -.045), y, z+g.uniform(-.015, .015)) for i, y in enumerate(Y)], .022, 'madeira2' if j % 2 else 'madeira', 4)
    o.objeto('Cerca de varas', c['horta'])
    # ---- campo: videiras com estacas e cevada madura (o jogo assenta cada planta no relevo)
    o = Obj(70); g = Random(14)
    for j in range(4):
        for i in range(9): videira(o, 8.7+i*1.08+g.uniform(-.06, .06), -7.2-j*1.65, g)
    o.objeto('Videiras', c['campo']); o = Obj(71)
    for j in range(16):
        for i in range(43): cevada(o, 1.4+i*.39+g.uniform(-.12, .12), -14.6-j*.37+g.uniform(-.1, .1), g)
    o.objeto('Cevada', c['campo'])
    # terra pisada na saída da carroça, diante do portão e em volta do poço
    o = Obj(80); o.poli([(-8.35+2.15*(1+.07*sin(5*t))*cos(t), -2.9+8.9*(1+.03*sin(3*t+1))*sin(t), .006) for t in [q*pi/20 for q in range(40)]], 'trilha'); o.poli([(-.5+2.3*(1+.09*sin(4*t))*cos(t), -6.6+1.9*(1+.09*sin(3*t))*sin(t), .009) for t in [q*pi/14 for q in range(28)]], 'trilha'); o.poli([(9.0+2.4*(1+.09*sin(4*t))*cos(t), .5+1.9*(1+.1*sin(3*t))*sin(t), .006) for t in [q*pi/14 for q in range(28)]], 'trilha')
    for i, (x, y) in enumerate(((-4.9, -5.2), (-3.2, -5.22), (-1.9, -5.2), (1.4, -5.2), (2.3, -5.2), (3.6, -5.2), (5.4, -5.2), (6.2, -3.6), (6.2, -.6), (6.22, 1.4), (5.0, 5.2), (2.0, 5.2), (-1.2, 5.2), (-3.9, 5.22), (-6.2, .6), (-6.2, -2.4), (7.5, .2), (9.6, 1.6), (11.7, -2), (11.7, 3), (13, -3.9), (15.4, -3.9))): matinho(o, x, y, .28, 10, i)
    for a in ((6.55, -4.4, .6, 90), (6.6, 4.7, .65, 95), (-2.0, 5.6, .5, 80), (3.4, -5.75, .5, 80)): arbusto(o, *a)
    o.em(); [pedra_solta(o, *q) for q in ((6.9, -2.0, .4, 1), (4.7, -5.7, .32, 2), (-3.7, -5.8, .3, 3), (7.0, 5.4, .5, 4), (10.6, 3.3, .34, 5))]; o.objeto('Terra pisada, mato e pedras', c['obj'])
    o = Obj(91); hidria(o, 10); o.objeto('Hídria na mão', c['hid']); o = Obj(92); saco(o, 0, 0, -.13, 0, (.56, .36, .26)); o.objeto('Saco na mão', c['sac']); hamaxa(c)
    return c, dict(prancha=((-10.5, -14.5, 8.5), (1.2, -.6, .6), 48), prancha08=((-8.6, -13, 6.0), (.2, .2, 1.0), 44), porta=((-.4, -11.0, 2.2), (0, 0, 1.3), 58), cima=((3.5, -9.5, 24), (3.5, -3.2, 0), 48), patio=((-.4, -4.3, 1.75), (-.6, 3, 1.0), 74), moagem=((-1.6, -.4, 1.7), (-5.1, .4, .8), 62), deposito=((-4.4, 1.0, 1.7), (-3.9, 4.4, .7), 78), cozinha=((-1.5, 1.0, 1.7), (-.5, 4.6, .7), 78), quarto=((3.3, -2.4, 1.75), (4.7, 1.0, .9), 78), poco=((6.9, -4.4, 2.9), (11.2, .9, .5), 56), carga=((-10.5, -1.6, 2.4), (-5.4, 3.0, .9), 56), campo=((6.8, -21.8, 4.6), (12, -9, .3), 58), fundo=((13, 14, 7), (2, 0, .8), 50))

PR.nova_base()
IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); MAT = mat_atlas('Objetos do sítio', IMG, .85)
c, vistas = sitio(); s = c['s']; bpy.context.window.scene = s; bpy.context.view_layer.update(); vestir(c); exportar(c, 'sitio.glb')
print('INFO', {g.name: sum(len(p.vertices)-2 for o in g.all_objects for p in o.data.polygons) for g in c['col'].children})
print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:16])
json.dump({'sitio': vistas}, open(SAIDA/'fonte/cameras.json', 'w'), indent=1); bpy.data.libraries.write(str(SAIDA/'sitio.blend'), {s}, fake_user=True)
