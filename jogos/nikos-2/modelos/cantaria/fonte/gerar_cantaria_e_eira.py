"""Cantaria B05 (6 x 4, fora do portão leste) e eira B06 (9 x 6, no trigal). Pranchas: docs/referencia/lote-01/B05-cantaria.png e B06-eira.png
Usa, sem editar, as peças de gerar_patio.py (que usa as do curtume, da carpintaria e do quarteirão 024). Frente em -Y, base em 0, pivô no centro.
  blender.exe -b --factory-startup --python fonte/gerar_cantaria_e_eira.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); PAT = AQUI.parents[3]/'lote-01-patio-de-cargas/blender/fonte/gerar_patio.py'
exec(compile(PAT.read_text(encoding='utf-8').split('def patio():')[0], str(PAT), 'exec'))
CORES.update(bloco='D9D2C2', bloco2='C9C0AD', face='EAE4D6', palha='C8A456', palha2='A57F3C', grao='C99B48', saco='D2B78A', saco2='BB9D6C', zocalo='A8513A')

def empena(p, x0, x1, pts, cor):
    """Placa vertical entre x0 e x1 com o contorno (y, z) dado, em ordem anti-horária vista de +X."""
    n = len(pts); p.adicionar(([(x, y, z) for x in (x0, x1) for y, z in pts], [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]), cor)

def picareta(o):
    """Picão de canteiro: cabo e cabeça de ferro com duas pontas."""
    o.tubo([(0, 0, 0), (0, 0, .62)], .018, 'madeira2', 6); o.tubo([(0, 0, .58), (.10, 0, .585), (.21, 0, .55)], .026, 'ferro', 5, .006); o.tubo([(0, 0, .58), (-.10, 0, .585), (-.21, 0, .55)], .026, 'ferro', 5, .006)

def cinzel(o, l=.24): o.tubo([(0, 0, 0), (0, 0, l*.8)], .013, 'ferro', 6); o.caixa((0, 0, l*.9), (.034, .010, l*.22), 'ferro')

def lascas(o, cx, cy, sx, sy, n, seed, z=.032):
    g = Random(seed)
    for i in range(n):
        s = g.uniform(.03, .10)*(1.5 if i % 7 == 0 else 1); a = sorted(g.uniform(0, 2*pi) for _ in range(5)); o.em(cx+g.gauss(0, sx), cy+g.gauss(0, sy), z, g.uniform(0, 6)); h = s*g.uniform(.25, .55)
        o.add([(s*cos(t), s*.7*sin(t), 0) for t in a]+[(g.uniform(-.2, .2)*s, g.uniform(-.2, .2)*s, h)], [(k, (k+1) % 5, 5) for k in range(5)], g.choice(['bloco', 'face', 'bloco2']))

def pedra_solta(o, x, y, s, seed): o.bruto((x, y, s*.24), (s, s*.74, s*.62), 'pedra2' if seed % 2 else 'pedra', (0, 0, seed*1.3), s*.07, 2)

def arbusto(o, bx, by, al, n):
    o.em(bx, by, 0)
    for q in range(5): o.tubo([(0, 0, 0), (.16*cos(q*1.3), .16*sin(q*1.3), al*.5), (.26*cos(q*1.3), .26*sin(q*1.3), al)], .015, 'madeira2', 3, .006)
    folhagem(o, [(bx+.23*cos(q*.9), by+.23*sin(q*.9), .24+al*.23*(q % 4)) for q in range(13)], int(bx*10)+90, n, (.10, .10, .09), (.09, .15))

# ================================================================ CANTARIA
def cantaria():
    c = cena('cantaria'); r = Random(17); A.ESTILO.clear(); col = c['col']; W, D = 3.0, 2.0; k = E/2; m = .38; e = m/2
    c['maco'] = A.colecao('Maco-mao', col); c['cin'] = A.colecao('Cinzel-mao', col); c['blo'] = A.colecao('Bloco-mao', col)
    A.bloco(c['alv'], 'Chão da oficina', -W+.08, -D+.06, 0, W-.08, D-.08, .03, 'Piso de terra')
    X1, X2, yc = -1.0, .5, 1.1                       # estoque | caminho | corte; cumeeira perto do fundo, como no corte A-A
    ze, zc, zf = 2.24, 3.12, 2.72                    # telheiro do estoque: beiral, cumeeira, fundo
    Ze, Zc, Zf = 2.52, 3.46, 3.0                     # parte do corte, mais alta
    # fundo e lateral leste rebocados sobre pedra; oeste e frente do estoque só com mureta
    muro(c, 'Fundo · corte', (W, D-k), (X2, D-k), Zf, [], COR, r, soco=.92); muro(c, 'Fundo · estoque', (X2, D-k), (-W, D-k), zf, [], COR, r, soco=.92)
    muro(c, 'Lateral leste', (W-k, -D), (W-k, D-E), Ze, [], COR, r, soco=.92)
    pedras(c, 'Mureta oeste', (-W+e, D-E), (-W+e, -D+m), .98, r, m); pedras(c, 'Mureta da frente', (-W, -D+e), (X1-.14, -D+e), .72, r, m, (1, 1))
    p = A.Pecas(); empena(p, W-E, W, [(-D, Ze), (D, Ze), (D, Zf), (yc, Zc), (-D, Ze+.001)], COR)
    y = lambda q: ze+(zc-ze)*(q+D)/(yc+D); Y = lambda q: Ze+(Zc-Ze)*(q+D)/(yc+D)
    empena(p, X2-.05, X2+.05, [(-D, y(-D)+.05), (yc, zc+.05), (D, zf+.05), (D, Zf), (yc, Zc), (-D, Ze)], COR)     # degrau entre os dois telhados
    p.caixa(X2, D-E, Zf-.02, W-E, D, Zf-.01, COR); p.caixa(-W, D-E, zf-.02, X2, D, zf-.01, COR); p.objeto('Empenas', c['alv'])
    kw = dict(caibro=.62, cheio=True)
    agua(c, 'Telhado do estoque', (-W, -D), (X2-.12, -D), yc+D, ze, zc-ze, r, beiral=.34, lat=.12, **kw); agua(c, 'Telhado do estoque · fundo', (X2-.12, D), (-W, D), D-yc, zf, zc-zf, r, beiral=.26, lat=.12, cume=False, **kw)
    agua(c, 'Telhado do corte', (X2, -D), (W, -D), yc+D, Ze, Zc-Ze, r, beiral=.34, lat=.16, **kw); agua(c, 'Telhado do corte · fundo', (W, D), (X2, D), D-yc, Zf, Zc-Zf, r, beiral=.26, lat=.16, cume=False, **kw)
    # esteios, linhas e pendurais
    p = A.Pecas(); yp = -D+.15; esc, nat = 'Madeira escurecida', 'Madeira natural'
    def esteio(x, yy, z0, z1, base=True, s=.10):
        p.caixa(x-s, yy-s, z0, x+s, yy+s, z1, nat)
        if base: p.caixa(x-.17, yy-.17, .03, x+.17, yy+.17, .15, 'Calcário claro')
    esteio(-W+.18, yp, .70, ze-.10, False); esteio(X1, yp, .03, ze-.10); esteio(X2, yp, .03, Ze-.10); esteio(2.0, yp, .03, Ze-.10, True, .07)
    esteio(-W+.18, yc-.35, .95, y(yc-.35)-.08, False, .08); esteio(X1, D-E-.10, .03, zf-.02); esteio(X2, D-E-.10, .03, Zf-.02)
    p.caixa(-W+.02, yp-.08, ze-.24, X2-.02, yp+.08, ze-.09, esc); p.caixa(X2-.10, yp-.08, Ze-.24, W-E, yp+.08, Ze-.09, esc)
    for x, a, b, cc in ((-W+.18, ze, y, zc), (X1, ze, y, zc), (X2, Ze, Y, Zc)):
        viga(p, (x, yp, a+.02), (x, D-E, a+.02), .11, .13, esc); viga(p, (x, yc, a+.06), (x, yc, cc-.12), .10, .10, nat)
    p.caixa(-W+.05, yc-.06, zc-.20, X2, yc+.06, zc-.07, esc); p.caixa(X2, yc-.06, Zc-.20, W-E, yc+.06, Zc-.07, esc)
    for x, s, z in ((-W+.18, 1, ze), (X1, -1, ze), (X1, 1, ze), (X2, -1, ze), (X2, 1, Ze), (2.0, 1, Ze)): viga(p, (x+s*.06, yp, z-.70), (x+s*.52, yp, z-.18), .08, .09, esc)
    p.objeto('Madeiras do telheiro', c['alv'])
    # estoque de blocos, em duas pilhas; o caminho do meio fica livre
    o = Obj(31); g = Random(8); Z = .03
    def bl(x, yy, t, z=Z, rz=0, cel=None): o.em(); o.bruto((x, yy, z+t[2]/2), t, cel or g.choice(['bloco', 'bloco', 'bloco2', 'face']), (0, 0, rz), .010, 2)
    bl(-2.30, 1.30, (.52, .50, .46), rz=.05); bl(-1.70, 1.32, (.50, .46, .44), rz=-.06); bl(-2.32, .74, (.50, .44, .42), rz=-.04); bl(-1.72, .74, (.46, .46, .40), rz=.08); bl(-2.02, 1.24, (.54, .48, .40), .50, .12)
    bl(-2.16, -.62, (.86, .52, .48), rz=.03); bl(-2.34, -1.22, (.46, .48, .44), rz=-.05); bl(-1.84, -1.24, (.44, .46, .40), rz=.05); bl(-1.42, -.95, (.40, .74, .46), rz=-.03); bl(-2.26, -.66, (.50, .44, .38), .52, -.10)
    o.objeto('Blocos do estoque', c['obj'])
    # o bloco em trabalho sobre calços, com a face de cima já lisa
    o = Obj(32); tx, ty = 1.72, -.72
    for s in (-1, 1): o.em(); o.caixa((tx+s*.32, ty, .03+.13), (.17, .74, .26), 'madeira', jit=.008)
    o.bruto((tx, ty, .29+.25), (1.12, .66, .50), 'bloco', (0, 0, .03), .017, 4); o.em(tx, ty, .545+.255, .03); o.caixa((-.16, 0, 0), (.72, .58, .022), 'face', jit=.004)
    for i in range(9): o.caixa((-.50+.036*i, -.336, -.10-.02*(i % 3)), (.012, .012, .20), 'bloco2', (0, .25, 0))     # riscos do ponteiro
    o.objeto('Bloco em trabalho', c['obj'])
    o = Obj(33); bl(1.02, -1.02, (.34, .40, .30), rz=.15); o.objeto('Bloco menor', c['obj'])
    # bancada robusta ao fundo e ferramentas
    bx, by, T = 1.72, 1.36, .83; o = Obj(41); o.em(bx, by, .03); mesa(o, 1.95, .52, .80, 5); tabua(o, (0, 0, .30), (1.5, .36, .05), 'tabua2'); o.objeto('Bancada', c['obj'])
    o = Obj(42); o.em(bx-.62, by-.05, T+.055, .3, 0, pi/2); malho(o); o.em(bx-.20, by-.12, T+.016, .2, 0, pi/2); cinzel(o); o.em(bx-.16, by-.02, T+.016, .05, 0, pi/2); cinzel(o, .28); o.em(bx-.12, by+.08, T+.016, -.1, 0, pi/2); cinzel(o, .2)
    o.em(); o.bruto((bx+.42, by+.02, T+.09), (.30, .24, .18), 'face', (0, 0, .2), .008, 2)
    o.em(bx+.72, by-.02, T+.012, .25); o.caixa((0, -.13, 0), (.34, .04, .018), 'madeira2'); o.caixa((-.15, .02, 0), (.04, .30, .018), 'madeira2')     # esquadro
    o.em(bx-.35, by, .36); o.bruto((0, 0, .10), (.34, .26, .20), 'bloco2', (0, 0, .1), .01, 2); o.em(bx+.35, by, .36); cesto(o, .15, .20, 10, False)
    # ferramentas penduradas no fundo
    o.em(); yw = D-E-.03; o.caixa((bx, yw, 1.72), (1.55, .05, .09), 'madeira')
    for i in range(6): x = bx-.62+.25*i; o.caixa((x, yw-.05, 1.72), (.02, .09, .02), 'madeira2'); o.em(x, yw-.075, 1.76, 0, pi); (picareta if i in (1, 4) else malho if i == 3 else (lambda q: cinzel(q, .34)))(o); o.em()
    o.objeto('Ferramentas', c['obj'])
    # prateleira no fim do caminho, no alto, com jarro e cesto
    o = Obj(43); o.caixa((-.25, D-E-.17, 1.52), (1.15, .32, .05), 'tabua')
    for s in (-1, 1): o.tubo([(-.25+s*.45, D-E-.02, 1.22), (-.25+s*.45, D-E-.28, 1.49)], .024, 'madeira2', 5)
    o.em(-.55, D-E-.17, 1.545); cesto(o, .13, .17, 10, False); o.em(-.20, D-E-.17, 1.545, e=.8); pote(o); o.em(.10, D-E-.17, 1.545, e=.62); pote(o, 'barro2'); o.objeto('Prateleira', c['obj'])
    o = Obj(44)
    for i, (x, yy, rr, h) in enumerate(((.82, .82, .20, .34), (2.48, .62, .21, .36), (2.46, -1.45, .22, .38), (3.32, -1.70, .22, .42))): o.em(x, yy, Z if x < 3 else 0, i); cesto(o, rr, h, 12, False, i)
    lascas(o, .82, .82, .06, .06, 9, 5, .25); lascas(o, 2.46, -1.45, .07, .07, 9, 6, .29); o.objeto('Cestos', c['obj'])
    # alavancas e tábuas encostadas por fora da parede leste
    o = Obj(45)
    for i, (yy, h, w) in enumerate(((-1.25, 1.55, .10), (-1.02, 1.72, .13), (-.76, 1.40, .09), (-.52, 1.62, .11))): o.em(W+.44, yy, 0, 0, 0, -.24); o.caixa((0, 0, h/2), (.05, w, h), ('madeira', 'tabua2', 'madeira2', 'tabua')[i])
    o.objeto('Alavancas e tábuas', c['obj'])
    o = Obj(60); lascas(o, tx, ty, .55, .42, 74, 1); lascas(o, -1.6, -.2, .7, .5, 26, 2); lascas(o, -.2, -1.0, .5, 1.0, 14, 3); lascas(o, .3, -2.7, 1.0, .35, 26, 4, .004); g = Random(5)
    for i in range(6): o.em(); s = g.uniform(.11, .19); o.bruto((tx+g.uniform(-.9, .9), ty+g.choice([-1, 1])*g.uniform(.46, .62), .03+s*.25), (s, s*.8, s*.6), 'bloco', (0, 0, g.uniform(0, 3)), .02, 1)
    o.objeto('Lascas no chão', c['obj'])
    # terra pisada diante da entrada, que se desfaz na grama
    o = Obj(61); o.poli([(.05+2.5*(1+.10*sin(3*t+1))*cos(t), -2.35+.85*(1+.12*sin(4*t))*sin(t), .006) for t in [q*pi/12 for q in range(24)]], 'umido')
    for i, (x, yy) in enumerate(((-3.12, -1.6), (-3.14, -.4), (-3.12, .9), (-2.6, -2.14), (-1.7, -2.16), (2.95, -2.16), (3.14, .3), (3.14, 1.4), (2.0, 2.14), (.4, 2.16), (-1.2, 2.14), (-2.4, 2.16), (3.7, -1.9), (3.62, -.2))): matinho(o, x, yy, .27, 11, i)
    for a in ((-3.5, -1.9, .45, 80), (3.5, 1.1, .6, 100), (-3.55, .1, .55, 95)): arbusto(o, *a)
    o.em(); [pedra_solta(o, *q) for q in ((-3.55, -1.2, .34, 1), (3.75, -.9, .30, 2), (2.9, -2.6, .26, 3))]
    o.objeto('Matinho e arbustos', c['obj']); arvore(c, -4.05, 1.35, 3.7, .9)
    o = Obj(71); malho(o); o.objeto('Maço', c['maco']); o = Obj(72); o.em(0, 0, -.12); cinzel(o, .30); o.objeto('Cinzel', c['cin']); o = Obj(73); o.bruto((0, 0, 0), (.36, .26, .22), 'bloco', (0, 0, 0), .010, 2); o.objeto('Bloco na mão', c['blo'])
    return c, dict(prancha=((-5.4, -7.8, 5.6), (.1, 0, .8), 42), porta=((-.2, -7.6, 1.9), (0, 0, 1.4), 50), cima=((0, -4.5, 11), (0, 0, 0), 40), dentro=((-.25, -2.3, 1.75), (1.2, 1.1, .9), 72), estoque=((.3, -.6, 1.8), (-2.2, .3, .6), 70), lado=((7, -5.5, 3.2), (.6, 0, 1.2), 42))

# ================================================================ EIRA E DEPÓSITO
def feixe(o, x, y, z=0, h=1.12, seed=1, rx=0, rz=0, n=34):
    """Feixe de cereal em pé: talos abertos em cima e embaixo, amarrado no meio, com espigas."""
    g = Random(seed); o.em(x, y, z, rz, rx); o.torno([(.17, 0), (.075, h*.52), (.15, h*.86), (0, h*.9)], 8, 'palha2')
    for i in range(n):
        a = i*2.4; q = math.sqrt((i+.5)/n); R0, R1 = .25*q+.02, .27*q+.03; hh = h*g.uniform(.86, 1.04); u, v = cos(a), sin(a); ce = 'palha' if i % 3 else 'palha2'
        o.tubo([(R0*u, R0*v, 0), (.085*q*u, .085*q*v, h*.52), (R1*u, R1*v, hh)], .015, ce, 3, .012); o.tubo([(R1*u, R1*v, hh), (R1*1.18*u, R1*1.18*v, hh+.07), (R1*1.36*u, R1*1.36*v, hh+.09)], .022, 'grao', 4, .006)
    o.torno([(.095, h*.48), (.112, h*.52), (.095, h*.56)], 9, 'corda')

def saco(o, x, y, z, rz=0, t=(.62, .40, .27), cel='saco'):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z'); o.M = M @ Matrix.Diagonal((t[0], t[1], t[2], 1))
    o.torno([(0, 0), (.36, 0), (.49, .22), (.50, .52), (.43, .82), (.26, .98), (0, 1.0)], 10, cel); o.M = M; o.tubo([(t[0]*.42, 0, t[2]*.62), (t[0]*.56, 0, t[2]*.72), (t[0]*.64, .02, t[2]*.70)], .045, cel, 6, .062); o.torno([(0, 0)], 3, 'corda') if 0 else None

def talha(o, cel='barro', n=14):
    o.torno([(0, 0), (.12, 0), (.24, .20), (.30, .44), (.27, .64), (.16, .78), (.135, .84), (.19, .89), (.175, .905), (.11, .86), (0, .74)], n, cel)
    for s in (-1, 1): o.tubo([(s*.15, 0, .83), (s*.27, 0, .82), (s*.30, 0, .72), (s*.24, 0, .66)], .022, 'barro2', 5)

def peneira(o, R=.36, n=18):
    P = [(R*cos(2*pi*i/n), R*sin(2*pi*i/n), 0) for i in range(n+1)]
    o.add([(p[0]*k, p[1]*k, z) for z in (-.045, .045) for k in (1, .94) for p in P[:n]], [q for i in range(n) for j in [(i+1) % n] for q in ((i, j, 2*n+j, 2*n+i), (n+j, n+i, 3*n+i, 3*n+j), (2*n+i, 2*n+j, 3*n+j, 3*n+i), (j, i, n+i, n+j))], 'madeira', None, True)
    o.poli([(p[0]*.95, p[1]*.95, -.028) for p in P[:n]], 'vime'); o.poli([(p[0]*.95, p[1]*.95, -.032) for p in reversed(P[:n])], 'vime')

def eira():
    c = cena('eira'); r = Random(23); A.ESTILO.clear(); col = c['col']; cx, cy = -1.5, 0; g = Random(4)
    c['var'] = A.colecao('Vara-mao', col); c['pen'] = A.colecao('Peneira-mao', col); c['sac'] = A.colecao('Saco-mao', col)
    # piso batido e anel de pedras de 6 u de diâmetro
    p = A.Pecas(); n = 40; q = lambda R, i: (cx+R*cos(2*pi*i/n), cy+R*sin(2*pi*i/n)); an = (0, .9, 1.8, 2.74)
    for k in range(3):
        for i in range(n):
            a, b, u, v = q(an[k], i), q(an[k], i+1), q(an[k+1], i+1), q(an[k+1], i); f = [(*a, .03), (*v, .03), (*u, .03)]+([(*b, .03)] if k else [])
            p.adicionar((f, [tuple(range(len(f)))]), 'Piso de terra')
    p.objeto('Piso batido', c['alv'])
    p = A.Pecas(); a = 0; N = 34; w = [r.uniform(.8, 1.2) for _ in range(N)]; tot = sum(w)
    for d in w:
        t = 2*pi*d/tot; h = .25+r.uniform(-.035, .035); f = lambda R, s: (cx+R*cos(a+t*s), cy+R*sin(a+t*s)); j = lambda: r.uniform(-.02, .02); R0, R1 = 2.70+j(), 3.0+j()
        B = [f(R0, .02), f(R1, .02), f(R1, .98), f(R0, .98)]; T = [f(R0+.035, .07), f(R1-.04, .07), f(R1-.04, .93), f(R0+.035, .93)]
        p.adicionar(([(*u, 0) for u in B]+[(*u, h+j()*.5) for u in T], A.BOX_FACES), r.choice(['Calcário claro', 'Calcário claro', 'Pedra calcária'])); a += t
    p.objeto('Anel de pedra', c['alv'])
    # palha espalhada, monte no meio e grão já solto
    o = Obj(11)
    for i in range(620):
        R = min(2.5, abs(g.gauss(0, 1.15 if i < 430 else .55))); t = g.uniform(0, 2*pi); l = g.uniform(.10, .24); b = g.uniform(0, pi); x, y = cx+R*cos(t), cy+R*sin(t); z = .035+max(0, .10*(1-R/1.1))+g.uniform(0, .02); u, v = l*cos(b)/2, l*sin(b)/2; e = .010
        o.em(); o.poli([(x-u+e*sin(b), y-v-e*cos(b), z), (x+u+e*sin(b), y+v-e*cos(b), z+g.uniform(0, .05)), (x+u-e*sin(b), y+v+e*cos(b), z+.004), (x-u-e*sin(b), y-v+e*cos(b), z+.004)], g.choice(['palha', 'palha', 'palha2', 'grao']))
    o.em(cx, cy); o.torno([(1.15, .031), (.8, .07), (.4, .115), (0, .13)], 15, 'palha'); o.em(cx-.95, cy-1.45); o.torno([(.46, .031), (.28, .11), (.1, .19), (0, .20)], 12, 'grao'); o.objeto('Palha e grão', c['obj'])
    # ---- depósito 3 x 4 sobre base de pedra de 0,6
    x0, x1, y0, y1 = 1.60, 4.50, -1.85, 2.05; zp, z0, sobe = .60, 2.42, .56; k = E/2; m = .40; e = m/2; b = .06
    pedras(c, 'Base · frente', (x0-b, y0-b+e), (x1+b, y0-b+e), zp+.04, r, m, (1, 1)); pedras(c, 'Base · leste', (x1+b-e, y0-b+m), (x1+b-e, y1+b-m), zp+.04, r, m)
    pedras(c, 'Base · fundo', (x1+b, y1+b-e), (x0-b, y1+b-e), zp+.04, r, m, (1, 1)); pedras(c, 'Base · oeste', (x0-b+e, y1+b-m), (x0-b+e, y0-b+m), zp+.04, r, m)
    o = Obj(12)
    for x in (2.05, 4.05): o.caixa((x, y0-b-.022, .33), (.24, .05, .14), 'escuro')
    for y in (-.6, .9): o.caixa((x1+b+.022, y, .33), (.05, .24, .14), 'escuro')
    o.objeto('Respiros da base', c['alv'])
    o = Obj(13)
    for i in range(9): w = (x1-x0-2*E)/9; tabua(o, (x0+E+(i+.5)*w, (y0+y1)/2, zp+.02), (w-.012, y1-y0-.1, .05), 'tabua' if i % 2 else 'tabua2')
    o.objeto('Assoalho', c['obj'])
    dx, dw, dt = 1.22, 1.06, 2.22                    # porta: centro a partir do canto oeste, largura, topo
    muro(c, 'Taipa · frente', (x0, y0+k), (x1, y0+k), z0, [(dx, dw, zp+.04, dt, 'vao')], COR, r, pedra=False); muro(c, 'Taipa · leste', (x1-k, y0+E), (x1-k, y1-E), z0, [], COR, r, pedra=False)
    muro(c, 'Taipa · fundo', (x1, y1-k), (x0, y1-k), z0, [], COR, r, pedra=False); muro(c, 'Taipa · oeste', (x0+k, y1-E), (x0+k, y0+E), z0, [], COR, r, pedra=False)
    o = Obj(14); za, zb = zp+.05, zp+.52; d = .012    # zócalo de barro avermelhado
    def faixa(a, b2): (ax, ay), (bx, by) = a, b2; o.em(); L = math.hypot(bx-ax, by-ay); s = max(1, round(L/.7)); [o.poli([(ax+(bx-ax)*i/s, ay+(by-ay)*i/s, za), (ax+(bx-ax)*(i+1)/s, ay+(by-ay)*(i+1)/s, za), (ax+(bx-ax)*(i+1)/s, ay+(by-ay)*(i+1)/s, zb), (ax+(bx-ax)*i/s, ay+(by-ay)*i/s, zb)], 'zocalo') for i in range(s)]
    faixa((x0, y0-d), (x0+dx-dw/2-.09, y0-d)); faixa((x0+dx+dw/2+.09, y0-d), (x1, y0-d)); faixa((x1+d, y0), (x1+d, y1)); faixa((x1, y1+d), (x0, y1+d)); faixa((x0-d, y1), (x0-d, y0)); o.objeto('Zócalo de barro', c['alv'])
    kw = dict(beiral=.34, lat=.30, caibro=.8, cheio=True); agua(c, 'Telhado leste', (x1, y0), (x1, y1), (x1-x0)/2, z0, sobe, r, **kw); agua(c, 'Telhado oeste', (x0, y1), (x0, y0), (x1-x0)/2, z0, sobe, r, cume=False, **kw)
    p = A.Pecas()
    for a in (y0, y1-E): p.adicionar(([(x, y, z) for y in (a, a+E) for x, z in ((x0, z0), (x1, z0), ((x0+x1)/2, z0+sobe))], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]), COR)
    p.objeto('Empenas', c['alv'])
    # estrutura de madeira à vista
    p = A.Pecas(); nat, esc = 'Madeira natural', 'Madeira escurecida'; s = .075; xm = (x0+x1)/2
    for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1), (x1, (y0+y1)/2), (x0, (y0+y1)/2)):
        p.caixa(x-s, y-s, zp+.03, x+s, y+s, z0, nat)
    for y in (y0, y1):
        p.caixa(x0-.12, y-s, z0-.07, x1+.12, y+s, z0+.07, esc); p.caixa(xm-.06, y-s*.9, z0+.05, xm+.06, y+s*.9, z0+sobe-.08, nat); f = -1 if y == y0 else 1
        for q in (-1, 1): viga(p, (xm+q*(x1-x0)/2+q*.10, y+f*.02, z0+.02), (xm, y+f*.02, z0+sobe-.06), .13, .10, esc)
        for q in (-1, 1): viga(p, (xm, y, z0+.10), (xm+q*.62, y, z0+sobe*.56), .08, .08, nat)
    for x in (x0, x1): p.caixa(x-s, y0, z0-.07, x+s, y1, z0+.06, esc)
    p.objeto('Madeiras do depósito', c['alv'])
    # meia folha fechada e meia folha aberta para dentro, como na vista geral
    xa = x0+dx-dw/2; folha(c, 'Porta · folha fechada', xa+.08, y0+.06, 0, dw/2-.09, dt-zp-.08, -1, zp+.05); folha(c, 'Porta · folha aberta', xa+dw-.08, y0+.12, pi/2-.10, dw/2-.09, dt-zp-.08, 1, zp+.05)
    o = Obj(15); o.poli([(x0+E, y0+1.62, zp+.05), (x1-E, y0+1.62, zp+.05), (x1-E, y0+1.62, z0), (x0+E, y0+1.62, z0)], 'escuro'); o.objeto('Escuro do fundo', c['alv'])
    o = Obj(16); z = zp+.05
    for i, (x, y, h, rz) in enumerate(((2.55, -.55, 0, .1), (3.15, -.60, 0, -.1), (3.75, -.55, 0, .05), (2.60, -.98, 0, 1.4), (3.0, -.62, .25, .05), (3.55, -.60, .25, .1), (2.55, -.62, .25, -.1), (2.85, -.60, .50, 0), (3.32, -.62, .50, .1), (3.05, -.60, .75, .05))): saco(o, x, y, z+h, rz, cel='saco' if i % 3 else 'saco2')
    o.objeto('Sacos de grão', c['obj'])
    # escada de mão até a porta
    o = Obj(17); ex, ya, yb = x0+dx, y0-.96, y0-.16
    for q in (-1, 1): o.tubo([(ex+q*.36, ya, 0), (ex+q*.33, yb, zp+.14)], .050, 'madeira', 6)
    for i in range(4): t = .16+.24*i; o.caixa((ex, ya+(yb-ya)*t, (zp+.14)*t), (.80, .15, .055), 'tabua')
    o.objeto('Escada', c['obj'])
    # feixes, cestos, peneira e talhas
    o = Obj(18)
    for i, a in enumerate(((-3.55, 2.62, 1.22), (-3.05, 2.98, 1.30), (-2.50, 3.22, 1.15), (.55, -2.78, 1.15), (1.02, -2.50, 1.22))): feixe(o, a[0], a[1], 0, a[2], i+1, 0, i)
    feixe(o, -3.95, 2.30, .16, 1.10, 9, -pi/2+.10, .7, 26); o.objeto('Feixes de cereal', c['obj'])
    o = Obj(19)
    for i, (x, y, rr, h) in enumerate(((-3.62, -2.72, .27, .46), (-3.10, -3.12, .25, .40), (1.36, .18, .16, .26))): o.em(x, y, .0, i); cesto(o, rr, h, 13, False, i); o.torno([(rr*.88, h*.86), (rr*.5, h*.99), (0, h*1.04)], 12, 'grao')
    o.em(-4.02, -2.20, .345, .75, 0, 1.12); peneira(o); o.objeto('Cestos e peneira', c['obj'])
    o = Obj(20); o.em(3.72, -2.36, 0, .4, e=.92); talha(o, 'saco2'); o.em(4.30, -2.32, 0, 1.2); talha(o); o.em(1.42, -1.98, 0, .1, e=1.0); talha(o); o.objeto('Talhas', c['obj'])
    # cerca rústica, pedras, mato e a oliveira atrás
    o = Obj(21); P = [(-5.25, .55), (-5.05, 1.85), (-4.55, 3.05)]; P2 = [(-1.95, 4.05), (-.75, 4.25), (.45, 4.20)]
    for Q in (P, P2):
        for i, (x, y) in enumerate(Q): o.em(x, y, 0, i); o.tubo([(0, 0, 0), (.02, 0, 1.02)], .055, 'madeira', 6, .045)
        for (a, b), (u, v) in zip(Q, Q[1:]):
            for z in (.42, .78): o.em(); o.tubo([(a-(u-a)*.08, b-(v-b)*.08, z), (u+(u-a)*.08, v+(v-b)*.08, z+.04)], .040, 'madeira2' if z > .5 else 'madeira', 5, .034)
    o.objeto('Cerca', c['obj'])
    o = Obj(22); [pedra_solta(o, *q) for q in ((-4.75, -1.15, .62, 1), (-1.2, 3.62, .55, 2), (-.1, 3.45, .70, 3), (-2.2, -3.62, .36, 4), (4.95, -.9, .34, 5), (-4.9, .1, .30, 6), (4.9, 2.4, .42, 7))]; o.objeto('Pedras soltas', c['obj'])
    o = Obj(23)
    for i in range(26): t = 2*pi*i/26+g.uniform(-.08, .08); R = 3.16+g.uniform(0, .2); x, y = cx+R*cos(t), cy+R*sin(t); (x < 1.3 or y > 2.3) and not (-1.6 < t-2*pi < 0 and False) and matinho(o, x, y, .24, 9, i)
    for i, (x, y) in enumerate(((1.95, -2.05), (4.62, -1.9), (4.72, -.2), (4.72, 1.0), (4.3, 2.26), (3.0, 2.28), (1.9, 2.26), (-5.2, 1.2), (-1.3, 4.1))): matinho(o, x, y, .28, 11, 40+i)
    for a in ((-5.05, -.55, .7, 120), (-4.05, 3.35, .75, 120), (4.95, 1.55, .6, 100), (-1.75, 3.65, .55, 90)): arbusto(o, *a)
    o.objeto('Matinho e arbustos', c['obj']); arvore(c, .95, 3.35, 4.3, .4)
    o = Obj(71); o.tubo([(0, 0, -.30), (0, .02, .5), (0, 0, 1.15)], .022, 'madeira', 6, .016); o.objeto('Vara', c['var']); o = Obj(72); peneira(o, .32); o.torno([(.27, -.026), (.15, .02), (0, .035)], 10, 'grao'); o.objeto('Peneira', c['pen']); o = Obj(73); saco(o, 0, 0, -.13, 0, (.56, .36, .26)); o.objeto('Saco', c['sac'])
    return c, dict(prancha=((-6.2, -9.0, 5.6), (.1, .2, .7), 44), porta=((2.6, -7.4, 1.9), (2.4, 0, 1.1), 48), cima=((0, -4.0, 13.5), (0, .2, 0), 42), dentro=((2.9, -3.9, 1.8), (2.9, 0, 1.2), 52), anel=((.6, -3.6, 1.8), (-2.2, .4, .2), 66), fundo=((7.4, 7.4, 4.6), (.8, .4, .8), 44))

PR.nova_base()
IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); VISTAS = {}
for nome, fn in (('cantaria', cantaria), ('eira', eira)):
    MAT = mat_atlas(f'Objetos da {nome}', IMG, .85); c, VISTAS[nome] = fn(); s = c['s']; bpy.context.window.scene = s
    bpy.context.view_layer.update(); vestir(c); exportar(c, nome+'.glb')
    mt = PR.metrica(c['col'], 'bairro'); print('INFO', nome, {k: mt[k] for k in ('triangulos_arquitetura', 'frente_u', 'fundo_u', 'altura_u', 'base_z', 'faces_degeneradas')})
    print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:14])
    bpy.data.libraries.write(str(SAIDA/(nome+'.blend')), {s}, fake_user=True)
json.dump(VISTAS, open(SAIDA/'fonte/cameras.json', 'w'), indent=1)
