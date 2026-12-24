"""Pátio de cargas B04 (ao lado da estalagem, 10 x 8). Prancha: docs/referencia/lote-01/B04-patio-de-cargas.png, espelhada: a estalagem fica à direita.
Usa, sem editar, as peças de gerar_curtume.py (que usa as da carpintaria e do quarteirão 024). Frente em -Y (entrada), base em 0, pivô no centro.
  blender.exe -b --factory-startup --python fonte/gerar_patio.py"""
from pathlib import Path
import struct, json as _json
AQUI = Path(__file__).resolve(); CURT = AQUI.parents[3]/'lote-01-curtume/blender/fonte/gerar_curtume.py'
texto = CURT.read_text(encoding='utf-8').split('def curtume():')[0]
alvo = "junco2='C2A05C')"; assert texto.count(alvo) == 1
exec(compile(texto.replace(alvo, "junco2='C2A05C', manta='A4472F', pano='E6CB9C', pano2='CFAE7C')"), str(CURT), 'exec'))
BURRO = AQUI.parents[4]/'jogos/nikos/modelos/0ad/donkey.glb'

def medir_burro(comprimento=1.9):
    """Altura e meia largura do lombo do burro que o jogo já usa (y para cima, z para a frente), na escala do jogo."""
    b = BURRO.read_bytes(); n = struct.unpack('<I', b[12:16])[0]; j = _json.loads(b[20:20+n]); a = j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]; v = j['bufferViews'][a['bufferView']]
    o = 28+n+v.get('byteOffset', 0)+a.get('byteOffset', 0); s = v.get('byteStride', 12); V = [struct.unpack('<3f', b[o+i*s:o+i*s+12]) for i in range(a['count'])]
    k = comprimento/(a['max'][2]-a['min'][2]); zc = (a['max'][2]+a['min'][2])/2; q = [((x)*k, (y-a['min'][1])*k, (z-zc)*k) for x, y, z in V]
    for t in range(-9, 10, 2): f = [p for p in q if abs(p[2]-t/10) < .1]; print('BURRO z', t/10, 'topo', round(max((p[1] for p in f), default=0), 2), 'meia largura', round(max((abs(p[0]) for p in f), default=0), 2), 'barriga', round(min((p[1] for p in f), default=0), 2))
    m = [p for p in q if abs(p[2]) < .25]; return max(p[1] for p in m), max(abs(p[0]) for p in m if p[1] > .6)

def fardo(o, c, t, seed=0, cel='pano', giro=0):
    """Trouxa de pano amarrada com corda nos dois sentidos. c = centro da base."""
    x, y, z = c; a, b, h = t; g = Random(seed)
    o.bruto((x, y, z+h/2), t, cel, (0, 0, giro), .016, 2); cs, sn = cos(giro), sin(giro); R = lambda u, v: (x+u*cs-v*sn, y+u*sn+v*cs)
    for u in ((-a*.22, a*.22) if a > .5 else (0,)):
        P = [(*R(u, v), z+w) for v, w in ((-b*.52, .02), (-b*.53, h*.5), (-b*.46, h*1.02), (0, h*1.05), (b*.46, h*1.02), (b*.53, h*.5), (b*.52, .02))]; o.tubo(P, .013, 'corda', 4)
    o.tubo([(*R(u, v), z+w) for u, w, v in ((-a*.52, .02, 0), (-a*.53, h*.5, 0), (-a*.46, h*1.03, 0), (0, h*1.06, 0), (a*.46, h*1.03, 0), (a*.53, h*.5, 0), (a*.52, .02, 0))], .013, 'corda', 4)

def caixote(o, c, t, giro=0, cel='tabua'):
    x, y, z = c; a, b, h = t; cs, sn = cos(giro), sin(giro); R = lambda u, v, w: (x+u*cs-v*sn, y+u*sn+v*cs, z+w); r = (0, 0, giro)
    o.caixa(R(0, 0, h/2), (a*.94, b*.94, h*.96), 'madeira2', r)
    for w in (.17, .5, .83):
        for s in (-1, 1): o.caixa(R(0, s*b*.475, h*w), (a, b*.05, h*.30), cel, r); o.caixa(R(s*a*.475, 0, h*w), (a*.05, b, h*.30), cel, r)
    for i in range(3): o.caixa(R((i-1)*a*.33, 0, h), (a*.31, b*1.03, .035), cel, r)
    for s in (-1, 1):
        for q in (-1, 1): o.caixa(R(s*a*.49, q*b*.49, h/2), (.055, .055, h), 'madeira', r)

def roda(o, x, y, R=.55):
    n = 18; P = [(x, y+R*cos(2*pi*i/n), R+R*sin(2*pi*i/n)) for i in range(n+1)]
    for dx in (-.03, .03): o.tubo([(p[0]+dx, y+(p[1]-y)*.955, R+(p[2]-R)*.955) for p in P], .042, 'madeira', 5)
    for i in range(8): a = 2*pi*i/8+.2; o.tubo([(x, y+.06*cos(a), R+.06*sin(a)), (x, y+R*.93*cos(a), R+R*.93*sin(a))], .028, 'madeira2', 5, .022)
    o.tubo([(x-.11, y, R), (x+.11, y, R)], .095, 'madeira2', 8)

def carroca(o):
    """Carroça de duas rodas, varais para a frente (-Y no espaço da peça)."""
    L, W, z = 1.75, 1.02, .66
    for i in range(5): tabua(o, (-W/2+.1+.205*i, 0, z), (.195, L, .05), 'tabua')
    for s in (-1, 1):
        o.tubo([(s*(W/2-.04), L/2, z-.07), (s*(W/2-.05), -L/2, z-.07), (s*(W/2-.12), -L/2-.8, z-.16), (s*(W/2-.16), -L/2-1.45, z-.34)], .045, 'madeira', 6, .034)
        for y in (-.78, 0, .78): o.caixa((s*(W/2+.0), y, z+.21), (.06, .07, .50), 'madeira')
        for w in (.13, .30, .43): tabua(o, (s*(W/2-.045), 0, z+w), (.035, L, .12), 'tabua')
        roda(o, s*(W/2+.17), .08)
    o.tubo([(-W/2-.3, .08, .55), (W/2+.3, .08, .55)], .045, 'madeira2', 6)
    for y in (-L/2+.02, L/2-.02):
        for w in (.13, .30): tabua(o, (0, y, z+w), (W-.08, .035, .12), 'tabua')
    o.tubo([(-W/2+.1, -L/2-1.36, z-.31), (W/2-.1, -L/2-1.36, z-.31)], .032, 'madeira2', 6)
    o.tubo([(-W/2+.1, -L/2-.55, z-.13), (W/2-.1, -L/2-.55, z-.13)], .032, 'madeira2', 6)
    o.tubo([(0, -L/2-.55, z-.10), (0, -L/2-.62, .01)], .035, 'madeira2', 5)     # escora que segura a carroça parada
    fardo(o, (-.22, .42, z+.03), (.44, .62, .36), 3); fardo(o, (.24, .40, z+.03), (.42, .60, .32), 4, 'pano2'); fardo(o, (.0, -.35, z+.03), (.78, .52, .34), 5, 'pano'); fardo(o, (.02, .22, z+.37), (.60, .42, .26), 6, 'pano2', .12)

def cocho(c, nome, cx, cy, w, l, h):
    p = A.Pecas(); g = Random(19); e = .17
    for x0, y0, x1, y1 in ((-w/2, -l/2, -w/2+e, l/2), (w/2-e, -l/2, w/2, l/2), (-w/2+e, -l/2, w/2-e, -l/2+e), (-w/2+e, l/2-e, w/2-e, l/2)):
        ao = x1-x0 > y1-y0; nn = 1 if ao else 3; L = y1-y0
        for i in range(nn):
            a, b = (y0, y1) if ao else (y0+L*i/nn+.004, y0+L*(i+1)/nn-.004); s = .02; j = lambda: g.uniform(-.008, .008)
            p.adicionar(([(cx+u, cy+v, .02) for u, v in ((x0, a), (x1, a), (x1, b), (x0, b))]+[(cx+u+j(), cy+v+j(), h+j()) for u, v in ((x0+s, a+s*.4), (x1-s, a+s*.4), (x1-s, b-s*.4), (x0+s, b-s*.4))], A.BOX_FACES), g.choice(['Calcário claro', 'Pedra calcária']))
    p.objeto(nome, c['alv']); o = Obj(80); W2, L2 = w/2-e, l/2-e; o.poli([(cx-W2, cy-L2, h-.10), (cx+W2, cy-L2, h-.10), (cx+W2, cy+L2, h-.10), (cx-W2, cy+L2, h-.10)], 'azul'); o.objeto('Água do cocho', c['obj'])

def patio():
    c = cena('patio'); r = Random(11); A.ESTILO.clear(); W, D = 5.0, 4.0; m = .42; e = m/2
    col = c['col']; c['far'] = A.colecao('Fardo-mao', col); c['car'] = A.colecao('Carga-burro', col); c['cab'] = A.colecao('Cabresto-mao', col)
    A.bloco(c['alv'], 'Solo do pátio', -W+.1, -D+.1, 0, W-.02, D-.1, .03, 'Piso de terra')
    # muro: baixo na frente e a oeste, mais alto no fundo; a parede da estalagem fecha o lado leste
    ex = 1.75; H = .75
    pedras(c, 'Muro da frente', (-W, -D+e), (ex, -D+e), H, r, m, (1, 1)); pedras(c, 'Muro oeste', (-W+e, .9), (-W+e, -D+m), H+.08, r, m); pedras(c, 'Muro do fundo', (W-.02, D-e), (2.12, D-e), 1.55, r, m, (1, 1))
    lajes(c, 'Entrada', ex+.1, -D-.25, W-.15, -D+m+.1, 0, r, t=.62, alt=.045)
    # depósito aberto ao fundo, uma água que sobe para trás (2,2 na frente, 2,8 atrás)
    ax0, ax1, ay0, ay1 = -W, 2.12, 1.0, D; z0, sobe = 2.24, .60; k = E/2
    muro(c, 'Depósito · fundo', (ax1, ay1-k), (ax0, ay1-k), z0, [], COR, r, soco=.45); muro(c, 'Depósito · oeste', (ax0+k, ay1-E), (ax0+k, ay0), z0, [], COR, r, soco=.45)
    p = A.Pecas(); p.adicionar(A.prisma([(ax0, ay0), (ax0+E, ay0), (ax0+E, ay1), (ax0, ay1)], z0, [z0, z0, z0+sobe, z0+sobe]), COR); p.caixa(ax0+E, ay1-E, z0, ax1, ay1, z0+sobe*(1-E/(ay1-ay0)), COR); p.objeto('Depósito · empena', c['alv'])
    agua(c, 'Telhado', (ax0, ay0), (ax1, ay0), ay1-ay0, z0, sobe, r, beiral=.34, lat=.16, cheio=True, caibro=.68)
    p = A.Pecas(); zf = z0-.10; PX = (ax0+E+.13, -1.42, ax1-.12)
    for x in PX: p.caixa(x-.11, ay0, .03, x+.11, ay0+.22, zf, 'Madeira natural'); p.caixa(x-.18, ay0-.07, .03, x+.18, ay0+.29, .13, 'Calcário claro')
    p.caixa(ax0+E, ay0+.03, zf-.15, ax1+.08, ay0+.19, zf+.02, 'Madeira escurecida')
    for x in PX: viga(p, (x, ay0+.05, zf+.02), (x, ay1-.12, z0+sobe-.17), .13, .13, 'Madeira escurecida')
    for x, s in ((PX[0], 1), (PX[1], -1), (PX[1], 1), (PX[2], -1)): viga(p, (x+s*.07, ay0+.11, zf-.68), (x+s*.60, ay0+.11, zf-.12), .08, .09, 'Madeira escurecida')
    p.objeto('Depósito · madeiras', c['alv'])
    cocho(c, 'Cocho', -4.12, -.72, .82, 1.85, .62)
    # estacas de amarrar, com corda
    o = Obj(81); X = (-3.6, -2.8, -2.0); y = -2.2
    for x in X: o.caixa((x, y, .50), (.15, .15, .98), 'madeira', (0, 0, .05*x)); o.caixa((x, y, 1.02), (.19, .19, .06), 'madeira2', (0, 0, .05*x)); o.tubo([(x+.095*cos(a), y+.095*sin(a), .80) for a in [k*pi/3 for k in range(7)]], .02, 'corda', 4)
    for a, b in zip(X, X[1:]): o.tubo([(a+(b-a)*t/6, y, .80-.17*sin(pi*t/6)) for t in range(7)], .021, 'corda', 5)
    o.objeto('Estacas de amarrar', c['obj'])
    o = Obj(82); carroca(o); a, tx, ty = -pi*.485, .78, -2.74; o.v = [Vector((v[0]*cos(a)-v[1]*sin(a)+tx, v[0]*sin(a)+v[1]*cos(a)+ty, v[2]+.03)) for v in o.v]; o.objeto('Carroça carregada', c['obj'])
    # cargas do depósito, encostadas no fundo; a faixa da frente fica livre para o ajudante
    o = Obj(83); z = .03
    for x, yy, zz, t, s, cel, g in ((-4.25, 3.38, z, (.72, .56, .46), 1, 'pano', .05), (-4.22, 3.40, z+.48, (.58, .48, .34), 2, 'pano2', -.08), (-3.42, 3.42, z, (.70, .52, .42), 3, 'pano2', -.04), (-1.05, 3.40, z, (.74, .56, .46), 4, 'pano', .03), (-.30, 3.44, z, (.58, .50, .40), 5, 'pano2', -.06), (-.72, 3.42, z+.48, (.62, .48, .34), 6, 'pano', .10)): fardo(o, (x, yy, zz), t, s, cel, g)
    o.objeto('Fardos do depósito', c['obj'])
    o = Obj(84); caixote(o, (-2.62, 3.42, z), (.62, .52, .50)); caixote(o, (-1.92, 3.44, z), (.56, .48, .44), .07, 'tabua'); caixote(o, (-2.32, 3.45, z+.52), (.52, .44, .38), -.10); caixote(o, (4.52, 1.35, z), (.62, .52, .46), 1.5); caixote(o, (4.50, 1.98, z), (.56, .50, .42), 1.62); caixote(o, (4.52, 1.62, z+.49), (.50, .44, .34), 1.45); o.objeto('Caixotes', c['obj'])
    o = Obj(85)
    for i, (x, yy, s) in enumerate(((.42, 3.42, 1.05), (.86, 3.46, .98), (.64, 3.08, 1.0), (-2.30, -3.24, 1.02), (-2.68, -3.32, .94))): o.em(x, yy, z, i*.9, e=s); anfora(o, 10)
    o.objeto('Ânforas', c['obj'])
    o = Obj(86)
    for i, (x, yy, rr, h, la) in enumerate(((1.36, 3.36, .27, .40, False), (2.72, 3.22, .30, .44, False), (3.36, 3.30, .26, .38, True), (4.02, 3.24, .29, .46, False), (-3.26, -3.24, .27, .36, False), (-3.84, -3.26, .25, .34, False))): o.em(x, yy, z, i); cesto(o, rr, h, 12, la, i+2)
    o.objeto('Cestos', c['obj'])
    # chão: pedras, palha caída e marcas de umidade perto do cocho
    g = Random(61); o = Obj(60)
    for i in range(16):
        x, yy = g.uniform(-4.2, 4.6), g.uniform(-3.2, .8); s = g.uniform(.10, .22); q = [k*pi/3+g.uniform(-.2, .2) for k in range(6)]; o.em(x, yy, .03); vs = [(s*cos(t), s*.75*sin(t), w) for w in (0, .012) for t in q]
        o.add([(0, 0, .016)]+vs, [(0, 7+k, 7+(k+1) % 6) for k in range(6)]+[(1+k, 1+(k+1) % 6, 7+(k+1) % 6, 7+k) for k in range(6)], g.choice(['pedra', 'pedra2']))
    for i in range(46): o.em(-2.6+g.gauss(0, .95), -1.45+g.gauss(0, .42), .034, g.uniform(0, 6)); o.caixa((0, 0, .006), (g.uniform(.12, .26), .014, .008), g.choice(['junco', 'junco2']))
    for x, yy, s in ((-3.45, -.7, .30), (-3.35, -1.35, .20)): o.em(x, yy, .0345, x); o.poli([(s*(1+.18*sin(3*t))*cos(t), s*.7*(1+.15*cos(2*t))*sin(t), 0) for t in [k*pi/5 for k in range(10)]], 'umido')
    o.objeto('Chão do pátio', c['obj'])
    o = Obj(62)
    for i, (x, yy) in enumerate(((-5.14, -3.2), (-5.16, -1.6), (-5.14, .2), (-5.16, 2.6), (-4.2, -4.16), (-2.6, -4.18), (-1.0, -4.16), (.6, -4.18), (1.6, -4.16), (-3.4, 4.16), (-1, 4.18), (1.6, 4.16), (3.4, 4.16), (-4.55, -3.4), (4.7, 2.9))): matinho(o, x, yy, .27, 11, i)
    for bx, by, al, n in ((-5.55, -2.4, .7, 120), (-3.3, -4.55, .55, 95), (4.55, .45, .75, 110), (-4.42, -2.55, .5, 80)):
        o.em(bx, by, 0)
        for q in range(5): o.tubo([(0, 0, 0), (.16*cos(q*1.3), .16*sin(q*1.3), al*.5), (.26*cos(q*1.3), .26*sin(q*1.3), al)], .015, 'madeira2', 3, .006)
        folhagem(o, [(bx+.23*cos(q*.9), by+.23*sin(q*.9), .24+al*.23*(q % 4)) for q in range(13)], int(bx*10)+80, n, (.10, .10, .09), (.09, .15))
    o.objeto('Matinho e arbustos', c['obj'])
    # peças que as pessoas e o burro levam
    o = Obj(71); fardo(o, (0, 0, -.17), (.46, .34, .34), 9); o.objeto('Fardo', c['far'])
    alto, larg = medir_burro(); o = Obj(72); n = 10; L = .30; w = larg+.035
    perfil = [(-w, alto-.52), (-w-.02, alto-.30), (-w*.86, alto-.10), (-w*.5, alto+.0), (0, alto+.035), (w*.5, alto+.0), (w*.86, alto-.10), (w+.02, alto-.30), (w, alto-.52)]
    vs = [(x, y, z) for y in (-L, L) for x, z in perfil]+[(x*.93, y, z-.02) for y in (-L, L) for x, z in perfil]; n = len(perfil)
    o.add(vs, [(i, i+1, n+i+1, n+i) for i in range(n-1)]+[(2*n+i+1, 2*n+i, 3*n+i, 3*n+i+1) for i in range(n-1)], 'manta')
    for y in (-L, L): o.tubo([(x, y, z) for x, z in perfil], .014, 'pano', 4)
    for s in (-1, 1): fardo(o, (s*(w+.17), 0, alto-.47), (.30, .62, .40), 7+s, 'pano' if s > 0 else 'pano2')
    fardo(o, (0, 0, alto+.03), (.44, .52, .27), 12, 'pano2'); o.tubo([(-w-.34, 0, alto-.25), (-w-.2, 0, alto+.02), (-.2, 0, alto+.33), (.2, 0, alto+.33), (w+.2, 0, alto+.02), (w+.34, 0, alto-.25)], .016, 'corda', 4)
    o.objeto('Carga do burro', c['car'])
    o = Obj(73); o.tubo([(i/6, 0, -.16*sin(pi*i/6)) for i in range(7)], .014, 'corda', 4); o.objeto('Cabresto', c['cab'])
    return c, dict(prancha=((6.6, -10.2, 6.6), (-.1, -.2, .5), 42), porta=((3.4, -9.6, 2.6), (-.4, 0, 1.0), 52), cima=((0, -3.4, 14.5), (0, 0, 0), 42), dentro=((3.2, -1.8, 1.9), (-2.2, 2.6, .9), 66), cocho=((.9, .4, 2.0), (-3.2, -1.7, .5), 62), carroca=((1.6, .9, 2.1), (-.1, -2.8, .5), 56))

PR.nova_base()
IMG = atlas(); MAT = mat_atlas('Objetos do pátio de cargas', IMG, .85); QUENTE = quentes(); QUENTE['cal'] = cal()
c, vistas = patio(); s = c['s']; bpy.context.window.scene = s
bpy.context.view_layer.update(); vestir(c); exportar(c, 'patio.glb')
m = PR.metrica(c['col'], 'bairro'); print('INFO', {k: m[k] for k in ('triangulos_arquitetura', 'frente_u', 'fundo_u', 'altura_u', 'base_z', 'faces_degeneradas')})
print('DET', sorted(((sum(len(p.vertices)-2 for p in o.data.polygons), o.name) for o in c['col'].all_objects), reverse=True)[:14])
json.dump({'patio': vistas}, open(SAIDA/'fonte/cameras.json', 'w'), indent=1)
bpy.data.libraries.write(str(SAIDA/'patio.blend'), {s}, fake_user=True)
