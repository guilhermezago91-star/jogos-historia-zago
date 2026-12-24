"""Curtume B03 (beira do Ilisso, 7 x 5). Prancha: docs/referencia/lote-01/B03-curtume.png
Usa, sem editar, as peças de gerar_carpintaria.py (que usa as do quarteirão 024). Frente em -Y (porta), base em 0, pivô no centro do lote.
  blender.exe -b --factory-startup --python fonte/gerar_curtume.py"""
from pathlib import Path
AQUI = Path(__file__).resolve(); CARP = AQUI.parents[3]/'lote-01-carpintaria/blender/fonte/gerar_carpintaria.py'
fonte = CARP.read_text(encoding='utf-8').split('def carpintaria():')[0]
for a, b in (("ferro='6A6C70')", "ferro='6A6C70', couro='A9683C', couro2='8C5230', pele='E0C6A0', pele2='CDAE84', azul='6E8C80', junco='D9BC78', junco2='C2A05C')"),
             (".73, .75))", "-9, -8))"), ("'Cal com faixa vermelha'", "'Cal simples'")):
    assert fonte.count(a) == 1, (a, fonte.count(a)); fonte = fonte.replace(a, b)
exec(compile(fonte, str(CARP), 'exec'))

def pedras(c, nome, a, b, h, rng, esp=.42, pontas=(0, 0)):
    """Muro baixo de pedra: miolo, faces de pedras talhadas dos dois lados e uma fiada de tampa."""
    T, L = A.na_face(a, b, 0); p = A.Pecas(); e = esp/2; p.caixa(0, -e+.03, 0, L, e-.03, h-.10, 'Calcário escuro'); J = {0}
    cor = lambda: rng.choice(['Calcário claro', 'Calcário claro', 'Pedra calcária'])
    n = max(1, round((h-.14)/.25)); hf = (h-.14)/n
    for lado in (-1, 1):
        for r in range(n):
            s = 0
            while s < L-.02:
                w = rng.uniform(.30, .58); w = L-s if L-s-w < .2 else w; j = lambda: rng.uniform(0, .022); f = lado*(e-.03); d = lado*(e+rng.uniform(.0, .035))
                q = [(s+.007+j(), r*hf+.006+j()), (s+w-.007-j(), r*hf+.006+j()), (s+w-.007-j(), (r+1)*hf-.006-j()), (s+.007+j(), (r+1)*hf-.006-j())]; m = (s+w/2, (r+.5)*hf)
                g = [(m[0]+(u-m[0])*.88, m[1]+(v-m[1])*.84) for u, v in q]; fs = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
                p.adicionar(([(u, f, v) for u, v in q]+[(u, d, v) for u, v in g], fs if lado < 0 else [t[::-1] for t in fs]), cor()); s += w
    for k, s in enumerate((0, L)):                                   # topo do muro à mostra no vão da porta
        if pontas[k]: p.caixa(s-.03, -e, 0, s+.03, e, h-.12, 'Calcário claro')
    s = 0
    while s < L-.02:
        w = rng.uniform(.38, .66); w = L-s if L-s-w < .25 else w; k = h+rng.uniform(-.035, .03); y = e+rng.uniform(.0, .03)
        p.adicionar(([(s+.006, -y, h-.15), (s+w-.006, -y, h-.15), (s+w-.006, y, h-.15), (s+.006, y, h-.15), (s+.035, -y+.05, k), (s+w-.035, -y+.05, k+rng.uniform(-.015, .015)), (s+w-.035, y-.05, k), (s+.035, y-.05, k)], A.BOX_FACES), cor()); s += w
    JUNTAS[p.objeto(nome, c['alv'], T).name] = J

CONTORNO = [(-.80, .64), (-.52, .50), (-.18, .57), (.18, .57), (.52, .50), (.80, .64), (.66, .30), (.57, -.05), (.63, -.38), (.84, -.66), (.52, -.58), (.22, -.55), (0, -.74), (-.22, -.55), (-.52, -.58), (-.84, -.66), (-.63, -.38), (-.57, -.05), (-.66, .30)]
def couro(o, f, cel, cel2, esp=.018, aneis=(1, .72, .42, .16)):
    """Pele aberta com as quatro patas; f leva (u, v) do contorno a um ponto do espaço. Duas faces e beirada."""
    n = len(CONTORNO); P = [Vector(f(u*k, v*k)) for k in aneis for u, v in CONTORNO]+[Vector(f(0, 0))]; N = len(P); m = len(aneis)
    nr = (P[1*n+5]-P[1*n]).cross(P[1*n+12]-P[1*n]).normalized()*esp; vs = P+[q+nr for q in P]
    lado = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(m-1) for k in range(n)]+[((m-1)*n+k, (m-1)*n+(k+1) % n, N-1) for k in range(n)]
    uv = lambda F: [[(.5+.46*(CONTORNO[a % n][0]*aneis[a//n] if a < N-1 else 0), .5+.6*(CONTORNO[a % n][1]*aneis[a//n] if a < N-1 else 0)) for a in q] for q in F]
    o.add(vs, lado, cel, uv(lado), True); o.add(vs, [tuple(N+a for a in reversed(q)) for q in lado], cel2, uv([q[::-1] for q in lado]), True)
    o.add(vs, [(k, N+k, N+(k+1) % n, (k+1) % n) for k in range(n)], cel2)

def raspador(o):
    """Raspador de dois cabos: lâmina curva, um cabo em cada ponta."""
    n = 8; b = []
    for i in range(n+1): x = -.19+.38*i/n; k = .035*(1-(x/.19)**2); b += [(x, k, -.004), (x, k, .004), (x, k+.045, .002), (x, k+.045, -.002)]
    o.add(b, [q for i in range(n) for a in [4*i] for q in ((a, a+4, a+5, a+1), (a+1, a+5, a+6, a+2), (a+2, a+6, a+7, a+3), (a+3, a+7, a+4, a))]+[(0, 1, 2, 3), (4*n+3, 4*n+2, 4*n+1, 4*n)], 'ferro')
    for s in (-1, 1): o.tubo([(s*.18, .01, 0), (s*.24, -.005, 0), (s*.33, -.015, 0)], .019, 'madeira2', 6)

def pote(o, cel='barro', n=10): o.torno([(0, 0), (.09, 0), (.15, .10), (.155, .19), (.11, .27), (.125, .30), (.09, .29), (0, .22)], n, cel)

def curtume():
    c = cena('curtume'); r = Random(7); A.ESTILO.clear(); W, D = 3.5, 2.5; m = .42; e = m/2; H = .9
    c['rasp'] = A.colecao('Raspador-mao', col := c['col']); c['jar'] = A.colecao('Jarro-mao', col)
    A.bloco(c['alv'], 'Solo do pátio', -W+.1, -D+.1, 0, W-.1, D-.1, .03, 'Piso de terra')
    # muro de pedra de 0,9 com a porta no lado da frente
    px, pw = -.80, 1.60
    pedras(c, 'Muro da frente O', (-W, -D+e), (px-pw/2, -D+e), H, r, m, (1, 1)); pedras(c, 'Muro da frente L', (px+pw/2, -D+e), (W, -D+e), H, r, m, (1, 1))
    pedras(c, 'Muro leste', (W-e, -D+m), (W-e, D-m), H, r, m); pedras(c, 'Muro oeste', (-W+e, -.5), (-W+e, -D+m), H, r, m); pedras(c, 'Muro norte', (W, D-e), (-.42, D-e), H, r, m, (1, 1))
    for s in (-1, 1): x = px+s*(pw/2+.21); pedras(c, 'Pilar da porta', (x-.21, -D+e), (x+.21, -D+e), 1.22, r, m+.06, (1, 1))
    lajes(c, 'Soleira', px-pw/2+.02, -D-.12, px+pw/2-.02, -D+m+.12, 0, r, t=.5, alt=.05)
    # abrigo de 3 x 3 no canto: paredes de cal ao fundo e a oeste, aberto para o pátio; uma água que sobe para o fundo
    ax0, ax1, ay0, ay1 = -W, -.5, -.5, D; z0, sobe = 2.30, .62; k = E/2
    muro(c, 'Abrigo · fundo', (ax1, ay1-k), (ax0, ay1-k), z0, [], COR, r, soco=.45); muro(c, 'Abrigo · oeste', (ax0+k, ay1-E), (ax0+k, ay0), z0, [], COR, r, soco=.45)
    p = A.Pecas(); p.adicionar(A.prisma([(ax0, ay0), (ax0+E, ay0), (ax0+E, ay1), (ax0, ay1)], z0, [z0, z0, z0+sobe, z0+sobe]), COR); p.caixa(ax0+E, ay1-E, z0, ax1, ay1, z0+sobe*(1-E/(ay1-ay0)), COR); p.objeto('Abrigo · empena', c['alv'])
    agua(c, 'Telhado', (ax0, ay0), (ax1, ay0), ay1-ay0, z0, sobe, r, beiral=.32, lat=.14, cheio=True, caibro=.62)
    p = A.Pecas(); zf = z0-.10
    for x, y, h in ((ax1-.1, ay0+.1, zf), (ax1-.1, ay1-E-.12, z0+.40), (ax0+E+.12, ay0+.1, zf)):
        p.caixa(x-.11, y-.11, .03, x+.11, y+.11, h, 'Madeira natural'); p.caixa(x-.17, y-.17, .03, x+.17, y+.17, .12, 'Calcário claro')
    p.caixa(ax0+E, ay0+.02, zf-.14, ax1+.06, ay0+.18, zf+.02, 'Madeira escurecida'); viga(p, (ax1-.1, ay0, zf), (ax1-.1, ay1-.1, z0+sobe-.16), .13, .14, 'Madeira escurecida')
    for a, b in (((ax1-.16, ay0+.1, zf-.62), (ax1-.66, ay0+.1, zf-.10)), ((ax0+E+.18, ay0+.1, zf-.62), (ax0+E+.68, ay0+.1, zf-.10)), ((ax1-.1, ay0+.16, zf-.62), (ax1-.1, ay0+.62, zf+.04))): viga(p, a, b, .08, .09, 'Madeira escurecida')
    p.objeto('Abrigo · madeiras', c['alv'])
    # esteira de sombra: ripas de junco amarradas, com barriga
    mx0, mx1, my0, my1 = -.42, 2.02, .72, 2.12; zz = lambda x: 2.36-.10*(x-mx0)/(mx1-mx0)-.13*sin(pi*(x-mx0)/(mx1-mx0))
    p = A.Pecas()
    for y in (my0+.05, my1-.05): p.caixa(mx1-.05, y-.05, .03, mx1+.05, y+.05, 2.34, 'Madeira natural')
    p.caixa(mx1-.045, my0-.12, 2.20, mx1+.045, my1+.10, 2.28, 'Madeira escurecida'); p.objeto('Esteira · paus', c['alv'])
    o = Obj(21); g = Random(22); n = 44
    for i in range(n+1):
        x = mx0+(mx1-mx0+.16)*i/n; z = zz(x)+.03; o.caixa((x, (my0+my1)/2+g.uniform(-.04, .04), z), ((mx1-mx0)/n*1.25, my1-my0+g.uniform(.06, .2), .016), g.choice(['junco', 'junco', 'junco2']), (0, 0, g.uniform(-.012, .012)))
    for y in (my0+.12, (my0+my1)/2, my1-.12): o.tubo([(mx0+(mx1-mx0+.1)*i/8, y, zz(mx0+(mx1-mx0+.1)*i/8)+.052) for i in range(9)], .013, 'corda', 4)
    for y in (my0+.05, my1-.05): o.torno([(0, 0)], 3, 'corda') if 0 else o.tubo([(mx1-.07, y-.06, 2.25), (mx1+.07, y+.06, 2.31)], .016, 'corda', 4)
    o.objeto('Esteira de sombra', c['cob'])
    # mesa de raspagem com a pele por cima
    tx, ty, th = -2.0, -.02, .80; tw, td = 1.25, .72; o = Obj(41); o.em(tx, ty, .03); mesa(o, tw, td, th, 1); o.objeto('Mesa de raspagem', c['obj'])
    def deita(u, v):
        x, y = u*.93, v*.80; dx, dy = max(0, abs(x)-tw/2-.015), max(0, abs(y)-td/2-.015); q = dx+dy
        return (math.copysign(min(abs(x), tw/2+.02+.25*dx), x), math.copysign(min(abs(y), td/2+.02+.25*dy), y), th+.066+.010*sin(5*u+3*v)-q*1.0)
    o = Obj(42); o.em(tx, ty, 0, .05); couro(o, deita, 'pele2', 'pele', .016, (1, .86, .70, .5, .25)); o.objeto('Pele na mesa', c['obj'])
    # tanque de pedra 1,5 x 1, meio enterrado
    qx, qy = 1.50, -1.36; p = A.Pecas(); r2 = Random(9)
    for x0, y0, x1, y1 in ((-.75, -.5, .75, -.28), (-.75, .28, .75, .5), (-.75, -.28, -.53, .28), (.53, -.28, .75, .28)):
        ao = x1-x0 > y1-y0; L = (x1-x0) if ao else (y1-y0); nn = 3 if ao else 1
        for f in range(2):
            for i in range(nn):
                a, b = L*i/nn, L*(i+1)/nn; j = lambda: r2.uniform(-.012, .012); B = (x0+a, y0, x0+b, y1) if ao else (x0, y0+a, x1, y0+b); za, zb = f*.27, (f+1)*.27-.008
                q = [(B[0]+.006, B[1]+.006), (B[2]-.006, B[1]+.006), (B[2]-.006, B[3]-.006), (B[0]+.006, B[3]-.006)]; s = .018 if f else .008; w = [(B[0]+s, B[1]+s), (B[2]-s, B[1]+s), (B[2]-s, B[3]-s), (B[0]+s, B[3]-s)]
                p.adicionar(([(qx+u, qy+v, za) for u, v in q]+[(qx+u+j()*.5, qy+v+j()*.5, zb+j()*.6) for u, v in w], A.BOX_FACES), r2.choice(['Calcário claro', 'Calcário claro', 'Pedra calcária']))
    p.objeto('Tanque', c['alv']); o = Obj(43); o.poli([(qx-.54, qy-.29, .43), (qx+.54, qy-.29, .43), (qx+.54, qy+.29, .43), (qx-.54, qy+.29, .43)], 'azul'); o.objeto('Água do tanque', c['obj'])
    o = Obj(44); o.em(); o.add([(qx-.50+.18*i, qy+(.52 if s else .25)+.0*i, z) for i in range(3) for s, z in ((0, .44), (1, .56))], [(0, 2, 3, 1), (2, 4, 5, 3)], 'pele2'); o.add([(qx-.50+.18*i, qy+.525, z) for i in range(3) for z in (.565, .27-.03*(i % 2))], [(0, 2, 3, 1), (2, 4, 5, 3)], 'pele'); o.objeto('Pele de molho', c['obj'])
    # armação de secagem 2 x 0,5 x 1,8 com a pele esticada
    fx, fy = 1.90, -.08; o = Obj(45); o.em(fx, fy, .03)
    for s in (-1, 1):
        for q in (-1, 1): o.tubo([(s*.95, q*.25, 0), (s*.90, q*.015, 1.72), (s*.89, -q*.03, 1.86)], .042, 'madeira', 6)
        o.tubo([(s*.93, -.17, .52), (s*.93, .17, .52)], .026, 'madeira2', 5); o.torno([(.058, 1.68), (.062, 1.72), (.058, 1.77)], 6, 'corda') if 0 else None
    o.tubo([(-1.12, 0, 1.70), (1.12, 0, 1.70)], .045, 'madeira', 7)
    o.objeto('Armação de secagem', c['obj'])
    o = Obj(46); o.em(fx, fy, .98); couro(o, lambda u, v: (u*.88, .05*cos(u*1.8)*cos(v*1.8)-.02, v*.80), 'couro', 'couro2')
    for u, v in ((-.70, .50), (-.25, .45), (.25, .45), (.70, .50)): o.tubo([(u*1.0, .0, v), (u, -.05, .74), (u, .0, .775), (u, .05, .74), (u*1.0, .015, v)], .011, 'corda', 4)
    for s in (-1, 1): o.tubo([(s*.72, 0, -.51), (s*.925, 0, -.60)], .011, 'corda', 4)
    o.objeto('Pele na armação', c['obj'])
    # prateleira baixa ao fundo do abrigo, com potes
    o = Obj(47); o.em(-1.95, 1.93, .03); mesa(o, 1.95, .42, .78, 3); o.objeto('Bancada do fundo', c['obj'])
    o = Obj(48)
    for i, (x, s) in enumerate(((-2.7, 1.0), (-2.32, .82), (-1.35, 1.05))): o.em(x, 1.95, .81, i, e=s); pote(o, 'barro' if i != 1 else 'barro2')
    o.em(-1.85, 1.92, .815, .2)
    for i in range(3): o.caixa((0, 0, .02+.035*i), (.40-.03*i, .27, .03), ('couro', 'pele2', 'couro2')[i], (0, 0, .12*i), .01)
    o.objeto('Potes e couros dobrados', c['obj'])
    o = Obj(49); o.em(-1.55, -.82, .03, .12); tabua(o, (0, 0, .40), (.85, .28, .07), 'tabua')
    for s in (-1, 1):
        for q in (-1, 1): tabua(o, (s*.32, q*.09, .18), (.06, .06, .37), 'madeira', (q*.2, s*-.12, 0))
    o.objeto('Banco', c['obj'])
    # cestos: pelos raspados, couros, e um pendurado
    o = Obj(50); o.em(-.98, 1.40, .03); cesto(o, .24, .40, 13, True, 3); o.em(-2.72, -1.45, .03); cesto(o, .27, .36, 13, False)
    o.em(-2.72, -1.45, .25, .4)
    for i in range(3): o.tubo([(-.17+.15*i, -.10, 0), (-.12+.14*i, .02, .20), (-.16+.15*i, .12, .02)], .055, ('couro', 'pele2', 'couro2')[i], 6)
    o.em(ax0+E+.17, .55, 1.42); cesto(o, .15, .22, 10, False); o.em(); o.tubo([(ax0+E+.05, .43, 1.64), (ax0+E+.03, .55, 1.95), (ax0+E+.05, .67, 1.64)], .012, 'corda', 4); o.caixa((ax0+E+.04, .55, 1.96), (.12, .035, .035), 'madeira2')
    o.objeto('Cestos', c['obj'])
    # jarros
    o = Obj(51); o.em(2.72, -1.28, .03, .5, e=1.0); hidria(o, 12); o.em(2.70, -1.78, .03, 1.4, e=.72); hidria(o, 10); o.em(.28, 1.86, .03, .2, e=1.12); anfora(o, 11); o.objeto('Jarros', c['obj'])
    # chão: pedras soltas, pelo raspado e manchas de água
    g = Random(61); o = Obj(60)
    for i in range(12):
        x, y = g.uniform(-3, 3), g.uniform(-1.9, 1.9); s = g.uniform(.10, .2); a = [k*pi/3+g.uniform(-.2, .2) for k in range(6)]; o.em(x, y, .03); vs = [(s*cos(t), s*.75*sin(t), z) for z in (0, .012) for t in a]
        o.add([(0, 0, .016)]+vs, [(0, 7+k, 7+(k+1) % 6) for k in range(6)]+[(1+k, 1+(k+1) % 6, 7+(k+1) % 6, 7+k) for k in range(6)], g.choice(['pedra', 'pedra2']))
    for i in range(26): o.em(tx+g.gauss(0, .5), ty-.25+g.gauss(0, .28), .034, g.uniform(0, 6)); o.add([(-.05, 0, 0), (0, -.02, .012), (.05, .01, 0), (0, .025, .004)], [(0, 1, 2, 3)], g.choice(['la', 'pele', 'pele2']))
    for x, y, s in ((.62, -1.5, .30), (1.4, -.72, .24), (.45, -1.05, .16)): o.em(x, y, .0345, x); o.poli([(s*(1+.18*sin(3*t))*cos(t), s*.7*(1+.15*cos(2*t))*sin(t), 0) for t in [k*pi/5 for k in range(10)]], 'umido')
    o.objeto('Chão do pátio', c['obj'])
    # verde em volta do muro e a oliveira
    o = Obj(62)
    for i, (x, y) in enumerate(((-3.62, -1.4), (-3.2, -2.64), (-2.0, -2.66), (.5, -2.66), (1.6, -2.68), (3.0, -2.66), (3.64, -1.2), (3.64, .6), (3.62, 1.9), (2.2, 2.64), (.6, 2.64), (-1.4, 2.66), (2.95, 1.95), (2.98, -2.0))): matinho(o, x, y, .26, 11, i)
    for bx, by in ((-3.95, 1.2), (3.95, -2.2)):
        o.em(bx, by, 0)
        for q in range(5): o.tubo([(0, 0, 0), (.16*cos(q*1.3), .16*sin(q*1.3), .28), (.26*cos(q*1.3), .26*sin(q*1.3), .55)], .015, 'madeira2', 3, .006)
        folhagem(o, [(bx+.24*cos(q*.9), by+.24*sin(q*.9), .28+.10*(q % 4)) for q in range(12)], int(bx*10)+80, 95, (.10, .10, .09), (.09, .15))
    o.objeto('Matinho e arbustos', c['obj'])
    arvore(c, 2.50, 1.55, 3.9, .6)
    o = Obj(71); raspador(o); o.objeto('Raspador', c['rasp']); o = Obj(72); o.em(0, 0, -.33); hidria(o, 10); o.objeto('Jarro', c['jar'])
    return c, dict(prancha=((-5.2, -8.4, 5.6), (.1, .1, .6), 40), porta=((-.8, -7.6, 2.4), (-.3, 0, 1.0), 48), cima=((0, -2.6, 11.5), (0, 0, 0), 38), dentro=((-.8, -2.2, 1.8), (-1.6, .8, 1.0), 74), tanque=((-.5, .6, 1.9), (1.9, -.9, .7), 66), fundo=((5.4, 5.2, 4.4), (0, 0, .7), 44))

PR.nova_base()
IMG = atlas(); MAT = mat_atlas('Objetos do curtume', IMG, .85); QUENTE = quentes(); QUENTE['cal'] = cal()
c, vistas = curtume(); s = c['s']; bpy.context.window.scene = s
bpy.context.view_layer.update(); vestir(c); exportar(c, 'curtume.glb')
m = PR.metrica(c['col'], 'bairro'); print('INFO', {k: m[k] for k in ('triangulos_arquitetura', 'frente_u', 'fundo_u', 'altura_u', 'base_z', 'faces_degeneradas')})
print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:12])
json.dump({'curtume': vistas}, open(SAIDA/'fonte/cameras.json', 'w'), indent=1)
bpy.data.libraries.write(str(SAIDA/'curtume.blend'), {s}, fake_user=True)
