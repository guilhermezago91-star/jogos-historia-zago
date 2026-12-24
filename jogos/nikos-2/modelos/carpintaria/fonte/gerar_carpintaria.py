"""Carpintaria B01 (praça das Oficinas, 7 x 7). Prancha: docs/referencia/lote-01/B01-carpintaria.png
Usa, sem editar, as peças de gerar_vida_de_bairro.py (quarteirão 024, aprovado). Frente em -Y, base em 0, pivô no centro do lote.
  blender.exe -b --factory-startup --python fonte/gerar_carpintaria.py [-- render]"""
from pathlib import Path
AQUI = Path(__file__).resolve(); ORIG = AQUI.parents[3]/'quarteiroes-plano/blender/fonte/gerar_vida_de_bairro.py'
txt = ORIG.read_text(encoding='utf-8').split('# ================================================================ execução')[0]
def troca(a, b):
    global txt
    assert txt.count(a) == 1, (a, txt.count(a)); txt = txt.replace(a, b)
troca("poco='B4603F')", "poco='B4603F', canico='CFAA62', canico2='B48C48', tabua='BB8B52', tabua2='A47440', apara='E3C08A', vide='5F8036', vide2='7C9A45', uva='4C2F4A', ferro='6A6C70')")
troca("if nome.startswith('madeira'):", "if nome.startswith(('madeira', 'tabua', 'canico')):")
troca("            if tp == 'reboco':", "            if tp == 'cal': uv = [(a/4+(.4 if ax == 0 else 0), .62+.3*((b*.25) % 1) if ax == 2 else b/4.3) for a, b in pl]\n            elif tp == 'reboco':")
troca("L = [(p[a], p[b]) for p in P]; u0", '''L = [(p[a], p[b]) for p in P]
                if cel.startswith(('madeira', 'tabua')) and max(q[1] for q in L)-min(q[1] for q in L) > max(q[0] for q in L)-min(q[0] for q in L): L = [(w, u) for u, w in L]   # veio ao longo da peça
                u0''')
exec(compile(txt, str(ORIG), 'exec'))
A.CORES['Cal branca'] = 'E9DDC9'; TIPO['Cal'] = 'cal'; COR = 'Cal branca'

def cal():
    """Cal gasta com faixa vermelha embaixo: a vertical da imagem é a altura real da parede (4,3 u)."""
    g = np.random.default_rng(5); yy = np.mgrid[0:Q, 0:Q][0]/Q*4.3; c = srgb
    t = mist(np.broadcast_to(c('EADFCB'), (Q, Q, 3)), c('DCCBB0'), .8*deg(onda(g, 60)+.5*onda(g, 16), -.2, 1.6))
    t = mist(t, c('F5EDDF'), .6*deg(onda(g, 30), .8, 1.9)); t = mist(t, c('BFA585'), .5*deg(onda(g, 40, .22, 1.8), 1.1, 2.3))
    v = mist(np.broadcast_to(c('A9482F'), (Q, Q, 3)), c('8F3A27'), deg(onda(g, 40), -.3, 1.5)); v = mist(v, c('D09A7C'), .55*deg(onda(g, 16)+.5*onda(g, 5), 1.3, 2.3))
    t = mist(v, t, deg(yy+.012*onda(g, 9), .73, .75)); t = mist(t, c('8C6A48'), .5*(1-deg(yy+.05*onda(g, 22), .05, .38)))
    r = np.abs(onda(g, 44)+.35*onda(g, 12)); t = mist(t, c('9A8468'), .4*(1-deg(r, 0, .03))*deg(onda(g, 70), .3, 1))
    return salva('Cal com faixa vermelha', t*(1+.025*onda(g, 4))[..., None], .95)

def tabua(o, c, t, cel, rot=(0, 0, 0)): o.caixa(c, t, cel, rot, .004)

def mesa(o, w, d, h, seed):
    """Tampo de tábuas grossas, pés abertos e travessa."""
    n = 3 if d > .6 else 2
    for i in range(n): tabua(o, ((i % 2)*.03, -d/2+(i+.5)*d/n, h-.05), (w-.03*(i % 2), d/n-.012, .10), 'tabua' if i % 2 else 'tabua2')
    for sx in (-1, 1):
        tabua(o, (sx*(w/2-.28), 0, h-.15), (.13, d*.92, .10), 'madeira')
        for sy in (-1, 1): tabua(o, (sx*(w/2-.24), sy*(d/2-.10), (h-.1)/2), (.11, .11, h-.1), 'madeira', (sy*.10, sx*-.10, 0))
    tabua(o, (0, 0, h*.36), (w-.5, .07, .09), 'madeira2')

def serra(o):
    """Serra reta de puxar: lâmina com dentes e cabo de madeira (sem a armação da prancha)."""
    n = 14; L = .52; vs = [(0, .055, z) for z in (-.003, .003)]+[(L, .03, z) for z in (-.003, .003)]
    for i in range(n+1):
        x = L*i/n; vs += [(x, -.03+.015*i/n+(.014 if i % 2 else 0), z) for z in (-.003, .003)]
    b = [4+2*i for i in range(n+1)]
    o.add(vs, [(0, *b, 2), (1, 3, *[i+1 for i in reversed(b)])]+[(b[i], b[i]+1, b[i+1]+1, b[i+1]) for i in range(n)]+[(0, 2, 3, 1)], 'ferro')
    o.tubo([(.02, .015, 0), (-.08, .02, 0), (-.17, 0, 0)], .021, 'madeira2', 6)

def enxo(o):
    """Enxó: cabo e lâmina atravessada, com o corte voltado para quem usa. Cabo ao longo de +Z, mão em 0."""
    o.tubo([(0, 0, -.10), (0, .012, .12), (0, 0, .34)], .017, 'madeira2', 6)
    o.add([(-.022, .05, .315), (.022, .05, .315), (.022, .05, .36), (-.022, .05, .36), (-.048, -.17, .245), (.048, -.17, .245), (.048, -.168, .252), (-.048, -.168, .252), (-.03, -.06, .315), (.03, -.06, .315), (.03, -.06, .345), (-.03, -.06, .345)],
          [(3, 2, 1, 0), (0, 1, 9, 8), (1, 2, 10, 9), (2, 3, 11, 10), (3, 0, 8, 11), (8, 9, 5, 4), (9, 10, 6, 5), (10, 11, 7, 6), (11, 8, 4, 7), (4, 5, 6, 7)], 'ferro')

def formao(o, l=.3):
    o.torno([(0, 0), (.02, .005), (.017, .06), (.02, .11), (.012, .125), (0, .125)], 7, 'madeira'); o.caixa((0, 0, .125+l*.3), (.026, .007, l*.6), 'ferro', taper=.9)

def malho(o): o.tubo([(0, 0, 0), (0, 0, .30)], .016, 'madeira2', 6); o.caixa((0, 0, .34), (.17, .10, .11), 'madeira', jit=.004)

def furador(o):
    """Furador de arco, em pé."""
    o.tubo([(0, 0, .0), (0, 0, .12)], .008, 'ferro', 5); o.torno([(0, .10), (.022, .12), (.022, .20), (.032, .21), (.032, .29), (.02, .30), (.02, .42), (.036, .43), (.03, .49), (0, .50)], 8, 'madeira2')
    o.torno([(.033, .22), (.037, .25), (.033, .28)], 8, 'corda'); o.tubo([(-.30+.6*i/8, -.04-.06*sin(pi*i/8), .25) for i in range(9)], .011, 'madeira', 5); o.tubo([(-.30, -.04, .25), (0, -.03, .25), (.30, -.04, .25)], .005, 'corda', 3)

def folhagem(o, pts, seed, n, abre, tam=(.12, .2)):
    q = Random(seed); o.em()
    for i in range(n):
        x, y, z = q.choice(pts); x += q.gauss(0, abre[0]); y += q.gauss(0, abre[1]); z += q.gauss(0, abre[2]); s = q.uniform(*tam)
        M = Matrix.Translation((x, y, z)) @ Euler((q.uniform(-.9, .9), q.uniform(-.9, .9), q.uniform(0, 2*pi))).to_matrix().to_4x4()
        P = [(0, -s*.5), (s*.5, -s*.28), (s*.38, s*.12), (0, s*.62), (-s*.38, s*.12), (-s*.5, -s*.28)]
        o.add([M @ Vector((a, b, s*.10 if k in (0, 3) else -s*.04)) for k, (a, b) in enumerate(P)], [(0, 1, 2, 3), (0, 3, 4, 5)], q.choice(['vide', 'vide', 'vide2', 'folha']))

def carpintaria():
    c = cena('carpintaria'); r = Random(11); col = c['col']; A.ESTILO.clear(); e = E/2; W = 3.45
    c['enxo'] = A.colecao('Enxo-mao', col); c['tab'] = A.colecao('Tabua-mao', col)
    A.bloco(c['alv'], 'Solo do pátio', -W, -W, 0, W, W, .03, 'Piso de terra')
    # cômodo e depósito ao fundo, com portas fechadas
    y0, H = 1.55, 2.62
    paredes(c, 'Cômodos', -W, y0, W, W, H, {'S': [(1.35, .92, 0, 2.02, 'porta'), (2.62, .46, 1.38, 1.86, 'janela'), (6.05, .92, 0, 2.02, 'porta')]}, COR, r, pedra='', soco=.3)
    agua(c, 'Telhado', (-W, y0), (W, y0), W-y0, H, .62, r, beiral=.30, lat=.03, cheio=False); uma_agua_fecho(c, 'Cômodos', -W, y0, W, W, H, .62, COR)
    # muros: altos ao fundo e descendo em degraus até a frente baixa
    for s, nm in ((-1, 'oeste'), (1, 'leste')):
        x = s*(W-e); cortes = [(y0, -1.05, 2.35), (-1.05, -2.1, 1.72), (-2.1, -W+E, 1.2)]
        for i, (a, b, h) in enumerate(cortes):
            P = ((x, a), (x, b)) if s < 0 else ((x, b), (x, a)); muro(c, f'Muro {nm} {i}', *P, h, [], COR, r, pedra=False)
            if i == 0: capa(c, f'Muro {nm} · capa', *P, h, r)
    px, pw, hf = -1.5, 1.6, 1.08                                  # porta da rua
    for a, b in ((-W, px-pw/2-.26), (px+pw/2+.26, W)): muro(c, 'Muro da frente', (a, -W+e), (b, -W+e), hf, [], COR, r, soco=.3)
    p = A.Pecas()
    for s in (-1, 1):
        x = px+s*(pw/2+.13); p.caixa(x-.13, -W-.02, 0, x+.13, -W+E+.02, 2.16, COR); x = px+s*(pw/2-.045); p.caixa(x-.045, -W+.03, .03, x+.045, -W+E-.03, 2.10, 'Madeira escurecida')
    p.caixa(px-pw/2-.34, -W-.05, 2.10, px+pw/2+.34, -W+E+.05, 2.24, 'Madeira escurecida'); p.objeto('Portal da rua', c['alv'])
    p = A.Pecas()
    for x in (px-pw/2-.60, px+pw/2+.26+.0):                        # ombro em degrau, como na prancha
        p.caixa(x, -W, hf-.02, x+.34, -W+E, 1.55, COR)
    p.objeto('Degraus do muro', c['alv'])
    agua(c | {'cob': c['alv']}, 'Telhas do portal', (px-pw/2-.34, -W-.02), (px+pw/2+.34, -W-.02), E+.06, 2.24, .12, r, beiral=.14, lat=.02, passo=.30, seg=.5, caibro=0, cume=False, tab=False)
    folha(c, 'Porta da rua', px-pw/2+.10, -W+E+.02, pi/2+.06, 1.30, 1.98, 1)
    lajes(c, 'Soleira', px-pw/2, -W-.32, px+pw/2, -W+E+.05, 0, r, t=.55, alt=.045)
    # cobertura de caniço sobre esteios
    cx0, cx1, cy = -1.05, W-E, -.12; zf, zb = 2.16, 2.50; p = A.Pecas()
    for x in (cx0+.12, 1.02, cx1-.14):
        p.caixa(x-.09, cy-.09, .03, x+.09, cy+.09, zf-.10, 'Madeira natural'); p.caixa(x-.15, cy-.15, .03, x+.15, cy+.15, .11, 'Calcário claro')
        for s in (-1, 1):
            if cx0 < x+s*.45 < cx1: viga(p, (x+s*.05, cy, zf-.62), (x+s*.46, cy, zf-.10), .07, .08, 'Madeira escurecida')
        viga(p, (x, cy-.22, zf-.02), (x, y0, zb-.05), .09, .10, 'Madeira escurecida')
    p.caixa(cx0-.12, cy-.07, zf-.14, cx1, cy+.07, zf-.01, 'Madeira natural'); p.caixa(cx0-.12, y0-.12, zb-.20, cx1, y0-.0, zb-.08, 'Madeira natural')
    p.objeto('Cobertura leve · esteios', c['alv'])
    o = Obj(21); g = Random(22); n = 58; inc = (zb-zf)/(y0-cy)
    for i in range(n):
        x = cx0-.18+(cx1-cx0+.16)*(i+.5)/n+g.uniform(-.012, .012); a = cy-.40+g.uniform(-.09, .06); z = lambda y: zf+.075+(y-cy)*inc
        o.tubo([(x, a, z(a)+g.uniform(0, .02)), (x+g.uniform(-.03, .03), y0-.01, z(y0)+g.uniform(0, .015))], g.uniform(.036, .046), g.choice(['canico', 'canico', 'canico2']), 4)
    for y in (cy-.18, .45, 1.2): o.tubo([(cx0-.18, y, zf+.125+(y-cy)*inc), (cx1-.03, y, zf+.125+(y-cy)*inc)], .02, 'canico2', 4)
    o.objeto('Caniço', c['cob'])
    # parreira junto ao muro oeste
    vx, p = -2.36, A.Pecas()
    for y in (-1.35, 1.05): p.caixa(vx-.06, y-.06, .03, vx+.06, y+.06, 2.12, 'Madeira natural')
    p.caixa(vx-.06, -1.65, 2.12, vx+.06, 1.40, 2.23, 'Madeira escurecida')
    for y in (-1.45, -.65, .15, .95): p.caixa(-W+E-.05, y-.035, 2.23, vx+.25, y+.035, 2.30, 'Madeira natural')
    p.objeto('Parreira · madeira', c['alv'])
    o = Obj(31); tr = [(-3.02, -1.5, .03), (-3.0, -1.44, .7), (-2.93, -1.5, 1.4), (-2.85, -1.35, 2.05), (-2.78, -.9, 2.34), (-2.85, .1, 2.36), (-2.7, 1.1, 2.35)]; o.tubo(tr, .05, 'madeira2', 6, .015)
    folhagem(o, [(-2.8+.3*(i % 3-1), -1.5+i*.2, 2.38) for i in range(15)], 32, 150, (.14, .10, .06)); folhagem(o, [(vx+.05, y, 2.12) for y in (-1.5, -1.1, -.3, .5, 1.2)], 33, 34, (.08, .16, .13)); folhagem(o, [(-2.95, -1.45, 1.75)], 34, 16, (.12, .14, .2))
    for x, y in ((-2.45, -.85), (-2.62, .35), (-2.3, .85)):
        for k in range(9): o.em(x+.04*cos(k*2.4), y+.04*sin(k*2.4), 2.06-.028*k); o.torno([(0, -.032), (.034, 0), (0, .032)], 5, 'uva')
    o.objeto('Parreira', c['obj'])
    # bancada principal 2,5 x 0,8 x 0,8, com uma tábua em trabalho e ferramentas
    bx, by, bh = .62, -1.45, .80; o = Obj(41); o.em(bx, by, .03, .03); mesa(o, 2.5, .8, bh, 1); o.objeto('Bancada', c['obj'])
    T = bh+.03; o = Obj(42); o.em(bx, by, 0, .03); tabua(o, (-.12, .08, T+.025), (1.75, .26, .05), 'tabua', (0, 0, .04))
    o.em(bx+.95, by-.12, T+.004, 1.9); serra(o)
    o.em(bx-1.0, by-.22, T+.021, .5, 0, pi/2); formao(o); o.em(bx-.78, by-.25, T+.021, .35, 0, pi/2); formao(o, .24); o.em(bx+.15, by-.27, T+.056, .15, 0, pi/2); malho(o)
    o.objeto('Tábua e ferramentas da bancada', c['obj'])
    # mesa pequena das ferramentas, sob a parreira
    o = Obj(43); o.em(-2.78, -.15, .03, pi/2); mesa(o, 1.15, .52, .62, 2)
    o.em(-2.70, .22, .652, 0, 0, 0); furador(o); o.em(-2.86, -.52, .672, .5, 0, pi/2); formao(o); o.em(-2.70, -.32, .706, 2.4, 0, pi/2); malho(o); o.em(-2.92, -.12, .671, 1.0, pi/2, 0); enxo(o)
    o.objeto('Mesa das ferramentas', c['obj'])
    # cavalete 1,2 x 0,6 x 0,8
    o = Obj(44); o.em(1.35, -2.72, .03, -.12); tabua(o, (0, 0, .74), (1.2, .13, .12), 'tabua2')
    for sx in (-1, 1):
        for sy in (-1, 1): tabua(o, (sx*.44, sy*.15, .36), (.08, .08, .74), 'madeira', (sy*.30, 0, 0))
        tabua(o, (sx*.44, 0, .36), (.05, .36, .07), 'madeira2')
    o.objeto('Cavalete', c['obj'])
    # estante de tábuas 1,85 x 0,5 x 1,6
    o = Obj(45); g = Random(46); sx0, sx1, sy = .22, 2.02, 1.26; o.em()
    for x in (sx0, sx1):
        for y in (sy-.2, sy+.2): tabua(o, (x, y, .84), (.08, .08, 1.62), 'madeira')
    for k, z in enumerate((.22, .66, 1.10, 1.54)):
        for q in (-1, 0, 1): tabua(o, ((sx0+sx1)/2, sy+q*.155, z), (sx1-sx0+.14, .145, .04), 'tabua2' if (k+q) % 2 else 'tabua')
        if k < 3:
            for q in range(3-k % 2): tabua(o, ((sx0+sx1)/2+g.uniform(-.12, .12), sy-.13+q*.13, z+.05+.0*q), (g.uniform(1.1, 1.5), .11, .055), g.choice(['tabua', 'tabua2', 'madeira']))
    for q in range(5): o.em(.55+.24*q, sy, 1.60, 0, pi/2); o.torno([(0, -.16), (.035, -.15), (.045, 0), (.03, .1), (.04, .16), (0, .17)], 7, 'tabua2')   # pés torneados prontos
    o.objeto('Estante de tábuas', c['obj'])
    # tábuas encostadas: na parede do fundo e no muro leste
    o = Obj(47); g = Random(48)
    def encosta(x, y, rz, w, h, t=.045, inc=.16): o.M = Matrix.Translation((x, y, .03)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(-inc, 4, 'X'); tabua(o, (0, 0, h/2), (w, t, h), g.choice(['tabua', 'tabua2', 'madeira']))
    for i, x in enumerate((-.42, -.24, -.05)): encosta(x, 1.24-.05*(i % 2), g.uniform(-.05, .05), .2, g.uniform(1.7, 2.05), inc=.13)
    for i in range(6): encosta(2.86-.045*(i % 2), -.62-.23*i, -pi/2+g.uniform(-.05, .05), .21, (2.05 if i < 2 else 1.65 if i < 5 else 1.5)+g.uniform(-.1, .1), inc=.15)
    o.objeto('Tábuas encostadas', c['obj'])
    o = Obj(49); o.em()                                             # vigas deitadas junto ao muro da frente
    for i, (y, z) in enumerate(((-2.93, .10), (-2.76, .10), (-2.85, .23))): tabua(o, (2.35+.05*i, y, z), (1.45, .14, .13), 'madeira' if i % 2 else 'tabua2')
    o.objeto('Vigas', c['obj'])
    # jarros e cestos
    o = Obj(51); o.em(2.93, .62, .03, .4, e=.92); hidria(o, 10); o.em(2.78, .22, .03, 2, e=.74); hidria(o, 10); o.objeto('Jarros', c['obj'])
    o = Obj(52); o.em(-2.9, .82, .03); cesto(o, .23, .40, 12, False); o.em(.35, -2.85, .03); cesto(o, .24, .30, 12, False)
    g = Random(53)
    def apara(x, y, z, s):                                          # apara enrolada
        a = g.uniform(0, 6); o.em(x, y, z, a, 0, 0); m = 5; w = s*.45; vs = [(s*.42*cos(4.4*i/m)*(1-.1*i), q*w, s*.42+s*.42*sin(4.4*i/m)*(1-.1*i)) for i in range(m+1) for q in (-1, 1)]
        o.add(vs, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(m)], g.choice(['apara', 'apara', 'tabua']))
    for i in range(16): apara(.35+g.uniform(-.14, .14), -2.85+g.uniform(-.14, .14), .24+g.uniform(0, .06), .09)
    for i in range(95):
        a, d = g.uniform(0, 2*pi), abs(g.gauss(0, .55)); x, y = bx+1.3*d*cos(a), by+.15+.75*d*sin(a)
        if x < 2.7 and -2.9 < y < .9: apara(x, y, .032, g.uniform(.05, .10))
    for i in range(12): apara(bx+g.uniform(-.7, .6), by+g.uniform(-.1, .3), T+.05*(i % 2), .06)
    o.objeto('Cestos e aparas', c['obj'])
    o = Obj(54)
    for i, (x, y) in enumerate(((-3.0, -1.75), (-3.05, 1.35), (3.0, -3.0))): matinho(o, x, y, .22, 7, i)
    o.objeto('Matinho', c['obj'])
    o = Obj(55); o.em(3.05, -3.80, 0)
    for k in range(5): o.tubo([(0, 0, 0), (.16*cos(k*1.3), .10*sin(k*1.3), .32), (.26*cos(k*1.3), .15*sin(k*1.3), .72)], .016, 'madeira2', 3, .006)
    folhagem(o, [(3.05+.2*cos(k*1.05), -3.80+.11*sin(k*1.05), .34+.13*(k % 5)) for k in range(12)], 56, 110, (.09, .06, .10), (.09, .15)); o.objeto('Arbusto da entrada', c['obj'])
    o = Obj(61); enxo(o); o.objeto('Enxó', c['enxo']); o = Obj(62); tabua(o, (0, 0, 0), (.95, .035, .22), 'tabua'); o.objeto('Tábua', c['tab'])
    return c, dict(prancha=((-6.2, -8.6, 6.6), (0, -.2, .7), 40), praca=((.4, -9.5, 2.6), (0, 0, 1.0), 44), cima=((0, -4.5, 13), (0, 0, 0), 38), dentro=((-1.5, -3.0, 1.9), (.9, .4, .9), 72), bancada=((.4, -3.2, 1.75), (.6, -1.3, .75), 58), fundo=((2.2, .9, 1.75), (-1.6, -2.2, .7), 70))

PR.nova_base()
IMG = atlas(); MAT = mat_atlas('Objetos da carpintaria', IMG, .85); QUENTE = quentes(); QUENTE['cal'] = cal()
c, vistas = carpintaria(); s = c['s']; bpy.context.window.scene = s
for k in ('enxo', 'tab'):                                           # as peças de mão ficam fora da cena do render
    for o in c[k].objects: o.hide_render = True
bpy.context.view_layer.update(); vestir(c); exportar(c, 'carpintaria.glb')
m = PR.metrica(c['col'], 'bairro'); print('INFO', {k: m[k] for k in ('triangulos_arquitetura', 'frente_u', 'fundo_u', 'altura_u', 'base_z', 'faces_degeneradas')})
print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:14])
json.dump({'carpintaria': vistas}, open(SAIDA/'fonte/cameras.json', 'w'), indent=1)
PR.enquadrar(s, *vistas['prancha'][:2], lens=30)
bpy.data.libraries.write(str(SAIDA/'carpintaria.blend'), {s}, fake_user=True)
