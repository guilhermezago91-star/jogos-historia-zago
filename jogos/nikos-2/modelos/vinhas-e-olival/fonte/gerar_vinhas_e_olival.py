"""Vinhedo murado e lagar (AGR-04, AGR-13) e casa do azeite com muro do olival (AGR-03, AGR-12).
Usa, sem editar, as peças de gerar_sitio.py. Frente em -Y (sul), base em 0, pivô no centro de cada construção.
  blender.exe -b --factory-startup --python fonte/gerar_vinhas_e_olival.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); SIT = AQUI.parents[3]/'sitio-de-familia/blender/fonte/gerar_sitio.py'
exec(compile(SIT.read_text(encoding='utf-8').split('def sitio():')[0], str(SIT), 'exec'))
for q in ('rio', 'alface', 'alface2', 'couve', 'couve2', 'alho', 'flor', 'brasa', 'cinza'): CORES.pop(q)
CORES.update(uva='4A2B52', uva2='6C3D6B', mosto='7E2B45', azeitona='66702F', azeitona2='43313B', azeite='A79230', fibra='C8A55E', solo2='9C8048'); assert len(CORES) <= 64, len(CORES)
nat, esc = 'Madeira natural', 'Madeira escurecida'; k, m = E/2, .42

def bagas(o, pts, r, cels, g, n=5):
    """Uvas ou azeitonas soltas."""
    M = o.M.copy()
    for x, y, z in pts: q = r*g.uniform(.82, 1.15); o.M = M @ Matrix.Translation((x, y, z)); o.torno([(0, -q), (q*.9, -q*.35), (q*.9, q*.35), (0, q)], n, g.choice(cels), 1, g.uniform(0, 6))
    o.M = M

def cheio(o, r, h, cels, g, n=46, b=.036):
    """Cesto cheio de frutos (usa a posição dada em o.em)."""
    cesto(o, r, h, 14, False); o.torno([(r*.88, h*.86), (r*.62, h*1.02), (r*.3, h*1.10), (0, h*1.12)], 10, cels[0])
    P = []
    for i in range(n): a, d = i*2.4, r*.86*math.sqrt((i+.5)/n); P.append((d*cos(a), d*sin(a), h*(1.13-.27*(d/r)**2)+b*.3))
    bagas(o, P, b, cels, g)

def pithos(o, h=1.5, cel='barro', tampa=True, n=18):
    """Vaso grande de armazenar, com cordões em relevo e boca coberta por pano amarrado."""
    M = o.M.copy(); s = h/1.5; o.M = M @ Matrix.Scale(s, 4)
    o.torno([(0, 0), (.17, 0), (.33, .22), (.47, .56), (.53, .88), (.49, 1.12), (.36, 1.30), (.27, 1.37), (.26, 1.42), (.34, 1.46), (.345, 1.50), (.25, 1.50), (.22, 1.38), (0, 1.30)], n, cel, 2)
    for z, R in ((.60, .487), (.98, .528)): o.torno([(R-.012, z-.03), (R+.018, z), (R-.014, z+.03)], n, 'barro2' if cel == 'barro' else 'barro')
    if tampa:
        o.torno([(.385, 1.36), (.355, 1.44), (.345, 1.53), (.20, 1.57), (0, 1.58)], n, 'linho', 2); o.torno([(.350, 1.41), (.378, 1.435), (.350, 1.46)], n, 'corda')
    o.M = M

def tina(o, x0, x1, y0, y1, h, e, g, z=0):
    """Tanque de pedra: duas fiadas de blocos em volta, aberto em cima."""
    o.em()
    for f in range(2):
        z0, z1 = z+f*h/2, z+(f+1)*h/2
        for lado in range(4):
            a0, a1 = (x0, x1) if lado < 2 else (y0+e, y1-e); s = a0
            while s < a1-.02:
                w = g.uniform(.36, .60); w = a1-s if a1-s-w < .26 else w; t = s+w/2; fixo = (y0+e/2, y1-e/2, x0+e/2, x1-e/2)[lado]
                c = (t, fixo) if lado < 2 else (fixo, t); d = (w-.012, e) if lado < 2 else (e, w-.012)
                o.bruto((c[0], c[1], (z0+z1)/2), (d[0], d[1], z1-z0-.008), g.choice(['pedra', 'pedra2', 'pedra2', 'bloco2']), (0, 0, 0), .012, 1); s += w

def cacho(o, x, y, z, g, s=1):
    """Cacho pendurado: cone irregular com bagas nos lados."""
    o.em(x, y, z-.17*s, g.uniform(0, 6), g.uniform(-.15, .15), 0, s); o.torno([(0, 0), (.032, .04), (.058, .10), (.050, .155), (0, .18)], 6, g.choice(['uva', 'uva', 'uva2']), 1)

def moita(o, pts, g, n, abre, tam):
    """Folhas de videira largas, viradas para fora e para cima (cinco pontas)."""
    o.em()
    for i in range(n):
        x, y, z = g.choice(pts); x += g.gauss(0, abre[0]); y += g.gauss(0, abre[1]); z += g.gauss(0, abre[2]); s = g.uniform(*tam)
        M = Matrix.Translation((x, y, z)) @ Euler((g.uniform(-1.0, 1.0), g.uniform(-1.0, 1.0), g.uniform(0, 2*pi))).to_matrix().to_4x4()
        P = [(0, -s*.42, 0), (s*.52, -s*.30, -s*.10), (s*.34, s*.10, -s*.03), (0, s*.62, .02), (-s*.34, s*.10, -s*.03), (-s*.52, -s*.30, -s*.10)]
        o.add([M @ Vector(p) for p in P], [(0, 1, 2, 3), (0, 3, 4, 5)], g.choice(['vide', 'vide', 'vide2', 'vide2', 'folha']))

def vide(tipo, seed):
    """Videira na origem, fileira ao longo de X. A rasteira, B com estaca, C com esteios e travessa (módulo de 1,6)."""
    o = Obj(seed); g = Random(seed)
    if tipo == 'A':
        o.tubo([(.05, 0, 0), (-.03, .03, .13), (.04, -.02, .27), (0, 0, .36)], .062, 'madeira2', 6, .046)
        for i in range(5): a = i*1.26+.3; o.tubo([(0, 0, .33), (.17*cos(a), .17*sin(a), .43), (.36*cos(a), .36*sin(a), .47), (.52*cos(a), .52*sin(a), .60)], .026, 'madeira2', 4, .010)
        moita(o, [(.42*q*cos(a), .42*q*sin(a), .50+.18*(1-q)) for a in [j*pi/4 for j in range(8)] for q in (.35, .9)], g, 56, (.10, .10, .07), (.13, .22)); C = [(.40*cos(a), .40*sin(a), .47) for a in (.5, 1.9, 3.0, 4.3, 5.4)]
    elif tipo == 'B':
        o.tubo([(.09, 0, 0), (.09, .01, 1.24)], .027, 'madeira', 5, .020); o.tubo([(-.05, 0, 0), (0, .04, .22), (-.06, 0, .46), (.03, 0, .68)], .055, 'madeira2', 6, .032)
        for s in (-1, 1): o.tubo([(0, 0, .56), (s*.24, .03*s, .74), (s*.46, 0, .86)], .021, 'madeira2', 4, .009)
        o.torno([(0, 0)], 3, 'corda') if 0 else o.tubo([(.03, 0, .66), (.11, 0, .67)], .035, 'corda', 5)
        moita(o, [(u*.42, 0, .74+.26*(1-abs(u))+v*.16) for u in (-1, -.6, -.2, .2, .6, 1) for v in (-.4, .4, 1)], g, 56, (.09, .13, .07), (.13, .22)); C = [(-.36, .10, .74), (-.12, -.12, .72), (.18, -.11, .76), (.38, .09, .75)]
    else:
        for s in (-.8, .8): o.tubo([(s, 0, 0), (s+.01, .01, 1.56)], .036, 'madeira', 6, .030)
        o.tubo([(-.84, .0, 1.42), (0, .0, 1.45), (.84, .0, 1.42)], .026, 'madeira', 5); o.tubo([(-.84, 0, .92), (.84, 0, .93)], .012, 'corda', 3)
        o.tubo([(-.10, 0, 0), (.02, .05, .30), (-.06, 0, .62), (.04, -.02, .95), (0, 0, 1.32)], .055, 'madeira2', 6, .028)
        for s in (-1, 1): o.tubo([(0, 0, 1.20), (s*.35, .02, 1.40), (s*.75, 0, 1.44)], .020, 'madeira2', 4, .010)
        moita(o, [(u*.72, 0, 1.40-.14*v) for u in (-1, -.7, -.4, -.1, .2, .5, .8, 1) for v in (0, 0, 1, 2)], g, 84, (.08, .12, .08), (.13, .23)); C = [(-.62, .06, 1.16), (-.36, -.08, 1.12), (-.12, .08, 1.18), (.16, -.08, 1.12), (.42, .06, 1.16), (.64, -.05, 1.18)]
    for x, y, z in C: cacho(o, x, y, z, g, g.uniform(.95, 1.25))
    return o

FILEIRAS = [(-34.8, -14.0, [-6, -3.5, -1, 1.5, 4, 6.5]), (-34.8, -14.0, [12, 14.5, 17, 19.5, 22]), (12.6, 23.8, [6+2.4*j for j in range(7)])]

def esteio(p, x, y, h, s=.09, base=True):
    p.caixa(x-s, y-s, .03, x+s, y+s, h, nat)
    if base: p.caixa(x-s-.08, y-s-.08, 0, x+s+.08, y+s+.08, .16, 'Calcário claro')

def vinho():
    c = cena('vinho'); r = Random(41); A.ESTILO.clear(); col = c['col']; g = Random(5)
    for n, q in (('muros', 'Muros'), ('chao', 'Terra'), ('va', 'Videira-A'), ('vb', 'Videira-B'), ('vc', 'Videira-C'), ('vara', 'Vara-mao'), ('cestom', 'Cesto-mao')): c[n] = A.colecao(q, col)
    A.bloco(c['alv'], 'Chão do lagar', -5.92, -3.92, 0, -.05, 3.92, .03, 'Piso de terra'); A.bloco(c['alv'], 'Chão da fermentação', -.05, .7, 0, 5.92, 3.92, .03, 'Piso de terra')
    H, up, HF = 2.7, .9, 2.58; J = lambda s: (s, .5, 1.45, 2.0, 'janela'); kw = dict(soco=.75)
    # paredes: fundo inteiro, oeste até a metade, divisória entre lagar e fermentação; o resto é mureta e esteio
    muro(c, 'Fundo · fermentação', (6, 4-k), (0, 4-k), HF, [], COR, r, **kw); muro(c, 'Fundo · lagar', (0, 4-k), (-6, 4-k), H, [J(3.0)], COR, r, **kw)
    muro(c, 'Oeste', (-6+k, 4), (-6+k, -.2), H, [J(2.0)], COR, r, **kw); muro(c, 'Divisória', (-k, .5), (-k, 4-E), H, [J(1.1)], COR, r, **kw)
    pedras(c, 'Mureta oeste', (-6+m/2, -.2), (-6+m/2, -4+m), 1.05, r, m); pedras(c, 'Mureta da frente', (-6, -4+m/2), (-3.75, -4+m/2), .85, r, m, (0, 1))
    pedras(c, 'Muro do pátio · frente', (2.5, -4+m/2), (6, -4+m/2), .80, r, m, (1, 0)); pedras(c, 'Muro do pátio · leste', (6-m/2, -4+m), (6-m/2, -.9), .80, r, m, (0, 1))
    p = A.Pecas(); xc = -3; placa_y(p, 4-E, 4, [(-6, H-.01), (0, H-.01), (0, H), (xc, H+up), (-6, H)], COR); p.objeto('Empena do fundo', c['alv'])
    T = dict(passo=.38, seg=.6, caibro=.7, cheio=True)
    agua(c, 'Telhado do lagar · oeste', (-6, 4), (-6, -4), 3, H, up, r, beiral=.32, lat=.16, **T); agua(c, 'Telhado do lagar · leste', (0, -4), (0, 4), 3, H, up, r, beiral=.08, lat=.16, cume=False, **T)
    agua(c, 'Telhado da fermentação', (.24, .85), (5.98, .85), 3.15, 2.22, .36, r, beiral=.34, lat=.16, cume=False, **T)
    p = A.Pecas()
    for y in (-3.8, -.35):                                                 # tesouras do lagar: linha, pendural, pernas e mãos-francesas
        p.caixa(-6.1, y-.08, H-.17, .1, y+.08, H-.02, esc); p.caixa(xc-.07, y-.07, H-.02, xc+.07, y+.07, H+up-.10, nat)
        for s in (-1, 1): viga(p, (xc+s*3.0, y, H-.03), (xc+s*.04, y, H+up-.13), .12, .13, esc); viga(p, (xc+s*.05, y, H+.10), (xc+s*1.25, y, H+.40), .08, .08, nat)
    for x, y in ((-5.8, -3.8), (-.16, -3.8), (-.16, -1.65)): esteio(p, x, y, H-.10)
    p.caixa(-5.89, -2.06, .95, -5.71, -1.88, H-.10, nat)
    for x, d in ((-5.8, 1), (-.16, -1)): viga(p, (x+d*.07, -3.8, H-.85), (x+d*.68, -3.8, H-.14), .08, .09, esc)
    p.caixa(-.24, -3.9, H-.17, -.08, .5, H-.03, esc); p.caixa(-5.88, -3.9, H-.17, -5.72, -.2, H-.03, esc); p.caixa(xc-.07, -3.95, H+up-.16, xc+.07, 3.75, H+up-.04, esc)
    for x in (2.05, 4.0, 5.84):
        esteio(p, x, 1.0, 2.10, .08); viga(p, (x, .86, 2.20), (x, 3.8, 2.52), .10, .11, esc)
        for s in ((-1, 1) if x < 5 else (-1,)): viga(p, (x+s*.06, 1.0, 1.52), (x+s*.52, 1.0, 2.04), .07, .08, esc)
    p.caixa(.0, .92, 2.02, 6.0, 1.08, 2.16, esc); p.objeto('Madeiras do lagar e da fermentação', c['alv'])
    # lagar: tanque 3,0 x 2,0 x 0,8, uvas pisadas, bica e jarro enterrado
    o = Obj(11); X0, X1, Y0, Y1 = -4.9, -1.9, .9, 2.9; tina(o, X0, X1, Y0, Y1, .80, .27, g, .03); o.objeto('Lagar · tanque de pedra', c['obj'])
    o = Obj(12); nx, ny = 12, 8; V = [(X0+.25+(X1-X0-.5)*i/nx, Y0+.25+(Y1-Y0-.5)*j/ny, .56+g.uniform(-.035, .035)) for j in range(ny+1) for i in range(nx+1)]
    for j in range(ny):
        for i in range(nx): q = j*(nx+1)+i; o.em(); o.add([V[a] for a in (q, q+1, q+nx+2, q+nx+1)], [(0, 1, 2, 3)], g.choice(['uva', 'uva', 'uva2', 'mosto']))
    o.em(); bagas(o, [(g.uniform(X0+.32, X1-.32), g.uniform(Y0+.32, Y1-.32), .59+g.uniform(0, .02)) for _ in range(190)], .042, ['uva', 'uva', 'uva2'], g); o.objeto('Lagar · uvas pisadas', c['obj'])
    o = Obj(13); bx = -2.55; o.em()
    for x, w, z, h, ce in ((bx, .34, .47, .06, 'tabua2'), (bx-.16, .05, .54, .14, 'tabua'), (bx+.16, .05, .54, .14, 'tabua')): o.caixa((x, .53, z), (w, .98, h), ce, (.045, 0, 0), .004)
    o.poli([(bx-.13, .06, .492), (bx+.13, .06, .492), (bx+.13, 1.0, .534), (bx-.13, 1.0, .534)], 'mosto')
    for s in (-1, 1): o.tubo([(bx+s*.13, .16, 0), (bx+s*.10, .18, .44)], .032, 'madeira2', 5)
    o.tubo([(bx, .06, .50), (bx, -.05, .47), (bx, -.13, .36), (bx, -.15, .26)], .034, 'mosto', 6, .022)
    o.em(bx, -.18, -.38, .4, e=.84); talha(o, 'barro', 16); o.em(bx, -.18); o.torno([(.135, .27), (0, .275)], 12, 'mosto'); anel_pedra(o, .36, .60, 1, .09, g, 11) if 0 else None
    for i in range(9): a = i*.7; o.bruto((.44*cos(a), .44*sin(a), .035), (.26, .17, .09), g.choice(['pedra', 'pedra2']), (0, 0, a+pi/2), .012, 1)
    o.em(); o.bruto((-4.35, .62, .22), (.80, .42, .40), 'pedra2', (0, 0, .02), .014); o.objeto('Lagar · bica, jarro e degrau', c['obj'])
    o = Obj(14); o.em(-5.12, -2.55, .03, pi/2); mesa(o, 1.2, .6, .74, 3); o.em(-5.12, -2.30, .77); cheio(o, .20, .17, ['uva', 'uva2'], g, 30); o.em(-5.10, -2.88, .77, .4, e=.8); pote(o); o.em(-5.02, -2.62, .77, .2, e=.55); pote(o, 'barro2')
    banco(o, -.62, -2.75, pi/2, 1.2); o.objeto('Mesa de escolher uvas e banco', c['obj'])
    o = Obj(15)
    for i, (x, y, R, h) in enumerate(((-4.95, -4.62, .36, .46), (-4.15, -4.78, .34, .42), (-3.15, .30, .30, .40), (-5.32, .42, .32, .42))): o.em(x, y, .0 if y < -4 else .03, i); cheio(o, R, h, ['uva', 'uva', 'uva2'], g, 60, .040)
    o.objeto('Cestos de uva', c['obj'])
    # fermentação: vasos grandes cobertos, mais um aberto, e ânforas
    o = Obj(16)
    for i, (x, h, ce) in enumerate(((.86, 1.50, 'barro'), (2.12, 1.38, 'poco'), (3.42, 1.55, 'barro'), (4.72, 1.42, 'poco'))): o.em(x, 3.05, .03, i); pithos(o, h, ce)
    o.em(5.36, 1.92, .03, 1); pithos(o, 1.18, 'barro', False); o.torno([(.17, 1.02), (0, 1.03)], 14, 'mosto'); o.objeto('Vasos de fermentação', c['obj'])
    o = Obj(17)
    for i, (x, y) in enumerate(((3.1, -3.05), (3.52, -3.12), (3.94, -3.02), (4.36, -3.10), (3.32, -2.68), (3.75, -2.66), (4.18, -2.70))): o.em(x, y, .0, i*1.3, g.uniform(-.05, .05), g.uniform(-.05, .05)); anfora(o); o.torno([(.075, .80), (.06, .86), (0, .87)], 8, 'linho')
    for i in range(26): a, d = g.uniform(0, 6.3), g.uniform(.2, .85); touceira(o, 3.75+d*cos(a), -2.88+d*.45*sin(a), .0, .16, g, 'palha', 4, .16, .012)
    o.objeto('Ânforas prontas para a viagem', c['obj'])
    o = Obj(18)                                                            # suporte de madeira com cestos vazios e funil
    for y in (-1.55, -2.35): o.tubo([(5.35, y, 0), (5.10, y, 1.15)], .032, 'madeira', 5); o.tubo([(4.72, y, 0), (5.10, y, 1.15)], .032, 'madeira', 5)
    for z, x0, x1 in ((.42, 4.86, 5.26), (.80, 4.99, 5.18)):
        for x in (x0, x1): o.tubo([(x, -1.45, z), (x, -2.45, z)], .022, 'madeira2', 5)
    o.em(5.06, -1.72, .44); cesto(o, .22, .24, 12, False); o.em(5.06, -2.20, .44); cesto(o, .20, .22, 12, False); o.objeto('Suporte com cestos vazios', c['obj'])
    # pérgola a leste, com banco à sombra
    o = Obj(19); q = Random(8); o.em()
    for x in (6.75, 9.05):
        for y in (.3, 2.5): o.tubo([(x, y, 0), (x+.02, y, 2.16)], .062, 'madeira', 7, .052)
        o.tubo([(x, -.05, 2.18), (x, 2.85, 2.18)], .052, 'madeira2', 6)
    for y in (.1, .7, 1.3, 1.9, 2.6): o.tubo([(6.45, y, 2.26), (9.35, y, 2.27)], .032, 'madeira', 5)
    for x, y in ((6.92, .38), (8.90, 2.42)): o.tubo([(x, y, 0), (x+.08, y+.04, .7), (x-.04, y, 1.4), (x+.10, y, 2.2)], .055, 'madeira2', 6, .03)
    moita(o, [(6.6+i*.45, .0+j*.45, 2.34) for i in range(7) for j in range(7)], q, 210, (.14, .14, .05), (.22, .34))
    for i in range(16): cacho(o, q.uniform(6.8, 9.0), q.uniform(.4, 2.5), 2.20, q, 1.35)
    banco(o, 7.9, 2.15, 0, 1.3); o.objeto('Pérgola', c['obj'])
    # muros das três parcelas, com passagem
    for nome, x0, x1, y0, y1, lado, a, b in (('A', -36, -12, -7.5, 8.5, 'L', -.9, .9), ('B', -36, -12, 10.5, 23.5, 'L', 12.2, 14.0), ('C', 10, 25, 3.9, 23.5, 'O', 6.3, 8.1)):
        mm = .40; e = mm/2; h = .60; M = c | {'alv': c['muros']}
        pedras(M, f'{nome} · norte', (x1, y1-e), (x0, y1-e), h, r, mm); pedras(M, f'{nome} · sul', (x0, y0+e), (x1, y0+e), h, r, mm)
        cega, aberta = (x0+e, x1-e) if lado == 'L' else (x1-e, x0+e)
        pedras(M, f'{nome} · fechado', (cega, y0+mm), (cega, y1-mm), h, r, mm); pedras(M, f'{nome} · passagem 1', (aberta, y0+mm), (aberta, a), h, r, mm, (0, 1)); pedras(M, f'{nome} · passagem 2', (aberta, b), (aberta, y1-mm), h, r, mm, (1, 0))
    # terra: leiras sob as videiras e caminhos pisados
    o = Obj(20); o.em(); q = Random(3)
    for x0, x1, L in FILEIRAS:
        for y in L:
            n = 34; P = [(x0-.9+(x1-x0+1.8)*i/n, y-.46+q.uniform(-.15, .13), .012) for i in range(n+1)]+[(x1+.9-(x1-x0+1.8)*i/n, y+.46+q.uniform(-.15, .13), .012) for i in range(n+1)]
            o.poli(P, 'solo2')
    def mancha(x, y, a, b, z=.008, n=30, s=1): o.poli([(x+a*(1+.07*sin(5*t+s))*cos(t), y+b*(1+.07*sin(3*t+s))*sin(t), z) for t in [j*2*pi/n for j in range(n)]], 'trilha')
    mancha(-9.2, -1.6, 3.6, 2.0); mancha(-3.4, -5.3, 4.6, 1.9, .010, 30, 2); mancha(3.0, -1.7, 3.4, 2.5, .009, 30, 3); mancha(1.6, -6.6, 1.5, 3.2, .007, 30, 4); mancha(8.0, 3.6, 2.4, 2.6, .006)
    o.objeto('Leiras e terra pisada', c['chao'])
    o = Obj(21)
    for i, (x, y) in enumerate(((-6.3, -2.2), (-6.3, 1.0), (-6.25, 3.2), (-5.4, -4.25), (6.25, -2.4), (6.2, 1.6), (6.3, 3.6), (3.2, 4.25), (-1.4, 4.2), (4.8, -4.25), (2.3, -4.2), (-11.6, 2.6), (-11.6, -4), (9.7, 5.0), (9.6, 10))): matinho(o, x, y, .28, 9, i)
    for a in ((6.7, -3.9, .6, 80), (-6.6, 4.4, .65, 80), (-11.3, 9.3, .55, 70)): arbusto(o, *a)
    o.em(); [pedra_solta(o, *a) for a in ((-7.0, -4.4, .42, 1), (6.9, 4.6, .5, 2), (9.2, .6, .3, 3), (-11.2, -8.2, .5, 5))]; o.objeto('Mato e pedras', c['obj'])
    for n, t, s in (('va', 'A', 3), ('vb', 'B', 7), ('vc', 'C', 12)): vide(t, s).objeto('Videira '+t, c[n])
    o = Obj(22); o.tubo([(0, 0, 0), (.01, 0, .7), (0, 0, 1.5)], .019, 'madeira2', 5, .015); o.objeto('Vara', c['vara']); o = Obj(23); cheio(o, .24, .26, ['uva', 'uva2'], g, 34); o.objeto('Cesto na mão', c['cestom'])
    return c, dict(prancha=((-1.2, -15.5, 3.6), (-.3, 0, 1.25), 44), frente=((0, -17, 2.2), (0, 0, 1.6), 44), lagar=((-1.2, -3.0, 1.75), (-3.5, 2.0, .7), 72), bica=((-1.0, -1.7, 1.3), (-2.7, .6, .45), 56), ferm=((1.2, -2.6, 1.8), (3.6, 3.0, .8), 66), cima=((1, -12, 21), (1, 0, 0), 48), leste=((14, -7, 4.5), (3, 1, 1), 48), muro=((-6.5, -7, 3.4), (-20, 3, .3), 56))

def azeite():
    c = cena('azeite'); r = Random(43); A.ESTILO.clear(); col = c['col']; g = Random(6)
    for n, q in (('muros', 'Muros'), ('chao', 'Terra'), ('pano', 'Pano-colheita'), ('rolo', 'Rolo-mao'), ('viga', 'Alavanca-mao'), ('vara', 'Vara-mao'), ('concha', 'Concha-mao')): c[n] = A.colecao(q, col)
    A.bloco(c['alv'], 'Chão', -4.92, -3.68, 0, 4.92, 3.68, .03, 'Piso de terra'); lajes(c, 'Piso de lajes', -4.55, -3.3, 4.70, 3.45, .012, r, t=.78, alt=.026)
    yf, yc, H, up, HB, xr = -.6, 1.5, 2.50, .72, 2.45, -2.4; J = lambda s: (s, .5, 1.45, 2.0, 'janela'); kw = dict(soco=.75); zt = lambda y: H+up*(y-yf)/(yc-yf)
    muro(c, 'Fundo', (5, 3.75-k), (-5, 3.75-k), HB, [J(2.6), J(5.4), J(8.6)], COR, r, **kw); muro(c, 'Leste', (5-k, yf), (5-k, 3.75-E), H, [J(2.2)], COR, r, **kw); muro(c, 'Oeste', (-5+k, 3.75), (-5+k, yf), H, [J(1.5)], COR, r, **kw)
    muro(c, 'Quarto do depósito · frente', (-5+E, .9), (xr, .9), 2.93, [J(1.1)], COR, r, **kw); muro(c, 'Quarto do depósito · porta', (xr-k, .9+k), (xr-k, 3.75-E), H, [(1.15, 1.4, 0, 2.1, 'vao')], COR, r, **kw)
    p = A.Pecas(); ga = [(yf, H-.06), (3.75, HB-.06), (3.75, HB), (yc, H+up), (yf, H)]; empena(p, 5-E, 5, ga, COR); empena(p, -5, -5+E, ga, COR); empena(p, xr-E, xr, [(.9+k, H-.01), (3.47, H-.01), (3.47, H+.03), (yc, H+up-.02), (.9+k, zt(.9+k)-.02)], COR); p.objeto('Empenas', c['alv'])
    T = dict(passo=.38, seg=.6, caibro=.7, cheio=True); agua(c, 'Telhado · frente', (-5, yf), (5, yf), yc-yf, H, up, r, beiral=.42, lat=.18, **T); agua(c, 'Telhado · fundo', (5, 3.75), (-5, 3.75), 3.75-yc, HB, H+up-HB, r, beiral=.30, lat=.18, cume=False, **T)
    p = A.Pecas()
    for x in (xr-.05, 1.35, 4.80): esteio(p, x, yf+.12, H-.14); [viga(p, (x+s*.07, yf+.12, H-.82), (x+s*.62, yf+.12, H-.16), .08, .09, esc) for s in (-1, 1) if -4.9 < x+s*.62 < 4.9]
    p.caixa(-4.95, yf+.03, H-.18, 4.95, yf+.21, H-.02, esc)
    for x in (1.35, 4.62): p.caixa(x-.07, yf+.1, H-.16, x+.07, 3.5, H-.03, esc); p.caixa(x-.06, yc-.06, H-.03, x+.06, yc+.06, H+up-.10, nat)
    p.caixa(xr, yc-.07, H+up-.16, 4.75, yc+.07, H+up-.04, esc); p.objeto('Madeiras do telhado', c['alv'])
    pedras(c, 'Mureta oeste', (-5+m/2, yf), (-5+m/2, -3.75+m), 1.05, r, m); pedras(c, 'Mureta leste', (5-m/2, -3.75+m), (5-m/2, yf), 1.05, r, m)
    pedras(c, 'Mureta da frente · oeste', (-5, -3.75+m/2), (-.85, -3.75+m/2), .72, r, m, (0, 1)); pedras(c, 'Mureta da frente · leste', (.95, -3.75+m/2), (5, -3.75+m/2), .72, r, m, (1, 0)); lajes(c, 'Soleira', -.8, -4.35, .9, -3.3, 0, r, t=.55, alt=.045)
    # 1 · esmagador: leito redondo de pedra, azeitonas e rolo
    cx, cy = -2.7, -2.0; o = Obj(31); o.em(cx, cy, .03); anel_pedra(o, .78, 1.02, 2, .23, g, 15); o.torno([(.80, .30), (.5, .325), (0, .33)], 18, 'azeitona2', 3)
    P = []
    for i in range(230): a, d = i*2.4, .74*math.sqrt((i+.5)/230); P.append((d*cos(a), d*sin(a), .345+g.uniform(0, .02)))
    bagas(o, P, .036, ['azeitona', 'azeitona', 'azeitona2', 'vide2'], g); o.objeto('Esmagador · leito', c['obj'])
    o = Obj(32); o.em(0, 0, 0, 0, 0, pi/2); R = .33; o.torno([(.06, -.43), (R-.03, -.44), (R, -.40), (R+.006, -.1), (R, .2), (R, .40), (R-.03, .44), (.06, .43)], 18, 'pedra2', 3); o.em(); o.tubo([(-1.42, 0, 0), (1.42, 0, 0)], .042, 'madeira', 7)
    for s in (-1, 1): o.tubo([(s*.44, 0, 0), (s*.50, 0, 0)], .075, 'madeira2', 8)
    o.objeto('Rolo de pedra', c['rolo'])
    # 2 · prensa: pés, base com canaleta, esteiras empilhadas; a alavanca vai à parte
    px, py, ax = 1.10, .55, -.50; o = Obj(33)
    for s in (-1, 1): o.caixa((ax, py+s*.21, .97), (.20, .16, 1.88), 'madeira2', jit=.006); o.tubo([(ax-.38, py+s*.21, .05), (ax-.04, py+s*.21, 1.05)], .055, 'madeira', 6)
    o.bruto((ax, py, .13), (.62, .95, .26), 'pedra', jit=.015); o.tubo([(ax, py-.36, 1.76), (ax, py+.36, 1.76)], .045, 'madeira', 7); o.tubo([(ax, py-.36, 1.38), (ax, py+.36, 1.38)], .045, 'madeira', 7)
    o.em(px, py, .03); o.torno([(.60, 0), (.62, .10), (.61, .40), (.66, .44), (.66, .52), (.58, .52), (.56, .485), (.47, .485), (.45, .52), (0, .52)], 20, 'pedra2', 4)
    for i in range(6): z = .52+i*.115; q = .43-.012*(i % 2)+g.uniform(-.01, .01); o.em(px+g.uniform(-.012, .012), py+g.uniform(-.012, .012), .03+z, i*.5); o.torno([(0, 0), (q-.05, 0), (q, .035), (q, .075), (q-.05, .11), (.16, .115), (0, .10)], 18, 'fibra' if i % 2 else 'corda', 6)
    o.em(px, py, .03); o.torno([(.40, 1.21), (.40, 1.27), (0, 1.27)], 16, 'tabua2', 2); o.caixa((0, 0, 1.33), (.52, .26, .12), 'madeira'); o.objeto('Prensa · pés, base e esteiras', c['obj'])
    o = Obj(34)                                                            # origem no pé da prensa; braço ao longo de +X
    for a, b, w in (((-.42, 0, .02), (3.55, 0, .20), .21),): t = Vector(b)-Vector(a); an = -math.atan2(t.z, t.x); o.caixa(((a[0]+b[0])/2, 0, (a[2]+b[2])/2), (t.length, .19, w), 'madeira', (0, an, 0), .008)
    for s in (0, .08, -.08): o.tubo([(.02+s, -.13, -.14), (.02+s, -.13, .16), (.02+s, .13, .16), (.02+s, .13, -.14), (.02+s, -.13, -.14)], .022, 'corda', 5)
    W = 3.22
    for s in (-1, 1): o.tubo([(W+s*.04, -.12, .30), (W+s*.04, .12, .30), (W+s*.12, .15, -.10), (W+s*.16, .10, -.42)], .022, 'corda', 5); o.tubo([(W+s*.04, -.12, .30), (W+s*.12, -.15, -.10), (W+s*.16, -.10, -.42)], .022, 'corda', 5)
    o.bruto((W, 0, -.68), (.56, .50, .56), 'pedra2', (0, 0, .1), .022, 2); o.tubo([(W-.33, 0, -.52), (W+.33, 0, -.50)], .035, 'madeira2', 6); o.objeto('Alavanca com peso de pedra', c['viga'])
    # 3 · bacias de decantar, com calha
    bx0, bx1, by0, by1 = 1.55, 3.55, -2.15, -1.20; o = Obj(35); tina(o, bx0, bx1, by0, by1, .42, .17, g, .03); o.em(); o.bruto(((bx0+bx1)/2, (by0+by1)/2, .23), (.17, by1-by0-.34, .38), 'pedra', jit=.008, cortes=1)
    for i, (a, b) in enumerate(((bx0+.16, (bx0+bx1)/2-.08), ((bx0+bx1)/2+.08, bx1-.16))): o.em(); o.poli([(a, by0+.16, .36), (b, by0+.16, .36), (b, by1-.16, .36), (a, by1-.16, .36)], 'azeite'); o.poli([(a+.10, by0+.26, .363), (a+.34, by0+.22, .363), (a+.42, by0+.40, .363), (a+.16, by0+.44, .363)], 'grao')
    s, t = Vector((1.62, .10, .50)), Vector((1.96, -1.28, .455)); d = (t-s); u = Vector((-d.y, d.x, 0)).normalized(); o.em()
    for w, h, ce in ((0, 0, 'tabua2'), (-.09, .05, 'tabua'), (.09, .05, 'tabua')): a, b = s+u*w+Vector((0, 0, h)), t+u*w+Vector((0, 0, h)); o.caixa((a+b)/2, (.20 if not w else .03, d.length, .035 if not w else .10), ce, (-math.atan2(d.z, math.hypot(d.x, d.y))*-1 if 0 else math.atan2(d.z, math.hypot(d.x, d.y)), 0, math.atan2(d.y, d.x)-pi/2))
    a, b = s+Vector((0, 0, .022)), t+Vector((0, 0, .022)); o.poli([a-u*.06, b-u*.06, b+u*.06, a+u*.06], 'azeite'); o.tubo([t+Vector((0, 0, .02)), t+Vector((.03, -.06, .0)), t+Vector((.04, -.09, -.09))], .022, 'azeite', 5); o.tubo([(1.88, -.72, 0), (1.84, -.70, .44)], .030, 'madeira2', 5); o.objeto('Bacias de decantar e calha', c['obj'])
    # 4 · depósito: vasos e ânforas no fundo e no quarto
    o = Obj(36)
    for i, (x, h, ce) in enumerate(((-1.55, 1.22, 'barro'), (-.62, 1.30, 'poco'), (.36, 1.18, 'barro'))): o.em(x, 3.0, .03, i); pithos(o, h, ce, i != 1)
    o.em(-.62, 3.0, .03); o.torno([(.30, 1.30), (.30, 1.33), (0, 1.35)], 14, 'tabua')
    for i, (x, y) in enumerate(((1.28, 3.18), (1.68, 3.22), (2.08, 3.18), (2.48, 3.22), (2.88, 3.18), (3.28, 3.22), (1.48, 2.82), (1.90, 2.80), (2.30, 2.82), (2.70, 2.80), (3.10, 2.84))): o.em(x, y, .03, i*1.3, g.uniform(-.04, .04), g.uniform(-.04, .04)); anfora(o)
    o.em(4.28, 3.05, .03); pithos(o, 1.15, 'poco'); o.objeto('Depósito do fundo', c['obj'])
    o = Obj(37)
    for i, (x, h) in enumerate(((-4.25, 1.15), (-3.35, 1.05))): o.em(x, 3.02, .03, i); pithos(o, h, 'barro' if i else 'poco')
    for i, (x, y) in enumerate(((-4.45, 2.15), (-4.42, 1.75), (-4.05, 1.38), (-4.45, 1.35))): o.em(x, y, .03, i); anfora(o)
    o.em(-3.45, 1.36, .03); cesto(o, .24, .30, 12, False); o.em(); o.caixa((1.95, 3.33, 1.72), (2.7, .30, .05), 'tabua')
    for i in range(7): o.em(.82+.38*i, 3.33, 1.745, i, e=(.7, .5, .8, .6, .75, .5, .65)[i]); (hidria if i % 3 == 2 else pote)(o)
    for x in (.9, 1.95, 3.0): o.em(); o.tubo([(x, 3.47, 1.40), (x, 3.20, 1.70)], .022, 'madeira2', 5)
    o.objeto('Quarto do depósito e prateleira', c['obj'])
    # cestos de azeitona, mesa de escolha e esteiras de reserva
    o = Obj(38); ol = ['azeitona', 'azeitona', 'azeitona2', 'vide2']
    for i, (x, y, R, h) in enumerate(((-1.18, -3.12, .27, .34), (-3.45, .38, .27, .34), (-4.22, -.88, .27, .34))): o.em(x, y, .03, i); cheio(o, R, h, ol, g, 60, .031)
    o.em(3.72, -3.02, .03); mesa(o, 1.2, .6, .74, 5); o.em(3.45, -3.02, .77); cheio(o, .20, .15, ol, g, 34, .029); o.em(3.98, -3.05, .77, .3, e=.75); pote(o); o.em(); bagas(o, [(g.gauss(3.75, .08), g.gauss(-2.92, .06), .80) for _ in range(12)], .026, ol, g)
    for i in range(4): o.em(4.36, -1.35, .03+i*.09, i); o.torno([(0, 0), (.32, 0), (.36, .03), (.36, .06), (.32, .09), (.12, .09), (0, .08)], 16, 'fibra' if i % 2 else 'corda', 5)
    for i, (x, y) in enumerate(((4.42, -2.05), (4.38, -2.44))): o.em(x, y, .03, i); anfora(o)
    o.objeto('Cestos, mesa e esteiras de reserva', c['obj'])
    # muro do olival (norte e leste), com passagem para a casa do azeite
    M = c | {'alv': c['muros']}; mm = .42
    pedras(M, 'Olival · norte', (-8, 8.75), (-36, 8.75), .60, r, mm, (0, 1)); pedras(M, 'Olival · leste 1', (-8+mm/2, .75), (-8+mm/2, 8.54), .60, r, mm, (1, 0)); pedras(M, 'Olival · leste 2', (-8+mm/2, -11.25), (-8+mm/2, -4.25), .60, r, mm, (1, 1))
    o = Obj(39); o.em()
    def mancha(x, y, a, b, z=.008, n=30, s=1): o.poli([(x+a*(1+.07*sin(5*t+s))*cos(t), y+b*(1+.07*sin(3*t+s))*sin(t), z) for t in [j*2*pi/n for j in range(n)]], 'trilha')
    mancha(-7.0, -2.2, 3.6, 2.0); mancha(-.6, -5.4, 5.6, 1.8, .010, 30, 2); mancha(-2.2, -9.4, 1.9, 3.8, .007, 30, 3); o.objeto('Terra pisada', c['chao'])
    o = Obj(40)
    for i, (x, y) in enumerate(((-5.3, -3), (-5.25, 1.6), (-5.3, 3.4), (5.3, -2.2), (5.25, 1.2), (3, 4.05), (-1.6, 4.05), (3.4, -4.0), (-3.6, -4.0), (-8.3, 3), (-7.4, 6.2), (-8.3, -7), (-14, 8.3), (-24, 9.1))): matinho(o, x, y, .28, 9, i)
    for a in ((5.6, 3.9, .6, 80), (-5.7, 4.3, .6, 80), (5.7, -4.1, .55, 70)): arbusto(o, *a)
    o.em(); [pedra_solta(o, *a) for a in ((-6.3, -4.8, .42, 1), (6.2, .6, .5, 2), (-8.9, 9.6, .5, 3))]; o.objeto('Mato e pedras', c['obj'])
    # colheita: pano estendido sob a árvore (furo no tronco), azeitonas caídas e cestos
    o = Obj(41); q = Random(4); o.em(); na, R = 20, (.42, 1.1, 1.75, 2.25); D = [[(R[j]*(1+(.10*sin(3*a+1)+.06*sin(5*a) if j else 0))*cos(a), R[j]*(1+(.10*sin(3*a+1)+.06*sin(5*a) if j else 0))*.86*sin(a), .035+(.045*q.random() if 0 < j < 3 else .012)) for a in [i*2*pi/na for i in range(na)]] for j in range(4)]
    for j in range(3): [o.add([D[j][i], D[j+1][i], D[j+1][(i+1) % na], D[j][(i+1) % na]], [(0, 1, 2, 3)], 'linho' if (i+j) % 5 else 'saco') for i in range(na)]
    bagas(o, [(d*cos(a), d*.86*sin(a), .095) for a, d in [(q.uniform(0, 6.28), q.uniform(.6, 1.95)) for _ in range(150)]], .034, ol, q, 4)
    folhagem(o, [(1.0, .6, .1), (-.9, -.7, .1), (.3, -1.3, .1), (-1.2, .7, .1)], 5, 30, (.4, .3, .01), (.07, .11))
    o.em(2.55, -.5, 0, 1); cheio(o, .28, .34, ol, q, 60, .031); o.em(2.35, .35, 0, 2); cesto(o, .26, .32, 13, False); o.objeto('Pano da colheita', c['pano'])
    o = Obj(42); o.tubo([(0, 0, -.5), (.02, 0, .8), (0, .02, 2.3)], .022, 'madeira2', 5, .012); o.objeto('Vara de colher', c['vara']); o = Obj(43); o.tubo([(0, 0, .10), (.02, 0, -.36)], .013, 'madeira2', 5); o.em(.02, 0, -.42); o.torno([(0, 0), (.06, .02), (.075, .07), (.065, .07), (0, .03)], 9, 'barro2'); o.objeto('Concha', c['concha'])
    return c, dict(prancha=((-2.6, -12.2, 4.6), (.1, -.4, .8), 46), frente=((0, -15, 2.2), (0, 0, 1.5), 42), moagem=((.2, -4.4, 1.9), (-2.7, -1.6, .5), 62), prensa=((-1.9, -2.6, 1.9), (1.3, .7, .9), 66), bacias=((.2, -2.9, 1.7), (2.6, -1.4, .3), 58), deposito=((-1.0, 1.7, 1.7), (1.5, 3.2, .7), 74), cima=((0, -11, 17), (0, -.2, 0), 46), leste=((11, -8, 4.6), (1, 0, .8), 46))

PR.nova_base()
IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); MAT = mat_atlas('Objetos das vinhas e do olival', IMG, .85); V = {}
for n, f in (('vinho', vinho), ('azeite', azeite)):
    c, V[n] = f(); s = c['s']; bpy.context.window.scene = s; bpy.context.view_layer.update(); vestir(c); exportar(c, n+'.glb')
    print('INFO', n, {q.name: sum(len(p.vertices)-2 for o in q.all_objects for p in o.data.polygons) for q in c['col'].children})
    print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:12]); bpy.data.libraries.write(str(SAIDA/(n+'.blend')), {s}, fake_user=True)
json.dump(V, open(SAIDA/'fonte/cameras.json', 'w'), indent=1)
