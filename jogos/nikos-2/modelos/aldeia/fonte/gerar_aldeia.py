"""Aldeia do norte: três modelos de casa, poço comum e santuário de beira de estrada (prancha "Olival, fazenda e curral na Ática"; D-174).
CasaA, Poco e Santuario são a peça de teste aprovada (entregas/aldeia-do-norte), sem mudança de forma. CasaB (com torre) e CasaC (pequena, de uma água) são novas.
Cada grupo tem o pivô no próprio centro; frente em -Y, base em 0.
  blender.exe -b --factory-startup --python fonte/gerar_aldeia.py -- <pasta entregas>"""
import sys
from pathlib import Path
ENT = Path(sys.argv[-1]); MEU = Path(__file__).resolve().parents[1]; ORI = ENT/'aldeia-do-norte/blender/fonte/gerar_aldeia.py'
__file__ = str(ORI)
_s = ORI.read_text(encoding='utf-8').split('PR.nova_base()')[0]
exec(compile(_s, str(ORI), 'exec'))
SAIDA = MEU; PR.OUT = SAIDA
_v = (ENT/'quarteiroes-plano/blender/fonte/gerar_vida_de_bairro.py').read_text(encoding='utf-8'); exec(_v[_v.index('def exportar('):_v.index('def cena(')].replace('export_extras=False', "export_extras=False, export_image_format='JPEG', export_jpeg_quality=86"))   # imagens menores

_i = _s.index('def seco('); _q = _s[_i:_s.index('def aldeia():')]                          # a mesma pedra seca, em blocos maiores (torre)
exec(_q.replace('def seco(', 'def secao(').replace('/.24', '/.44').replace('(.20, .60)', '(.46, .98)').replace('< .17', '< .34'))
T = dict(passo=.38, seg=.6, caibro=.7, cheio=True); J = lambda s, w=.5, a=1.45, b=1.98: (s, w, a, b, 'janela'); P = lambda s, w=1.1, h=2.0: (s, w, 0, h, 'vao')
OCRE = next(q for q in A.CORES if q.startswith('Reboco')); PE = 'Calcário escuro'; k = E/2; nat, esc = 'Madeira natural', 'Madeira escurecida'

def andares(c, nome, a, b, cortes, vaos, r):
    """Parede da torre em pisos empilhados (a função das casas não aceita uma janela por cima da outra)."""
    F, _ = A.na_face(a, b, 0)
    for z0, z1 in zip(cortes, cortes[1:]):
        L = [v for v in vaos if z0 <= v[2] < z1]; A.parede(c['alv'], f'{nome} {z0}', a, b, z0, z1-z0, PE, r, [(s, w, p0-z0, p1-z0, t) for s, w, p0, p1, t in L], esp=E, soco=0)
        for s, w, p0, p1, t in L:
            if t == 'janela': o = Obj(); o.poli([F(s-w/2, .045, p0), F(s+w/2, .045, p0), F(s+w/2, .045, p1), F(s-w/2, .045, p1)], 'escuro'); o.objeto(nome+' · fundo', c['alv'])

def verga(p, x, y, w, h):
    p.caixa(x-w/2-.18, y-.05, h, x+w/2+.18, y+E-.02, h+.17, esc); [p.caixa(x+q*(w/2-.045)-.05, y+.02, 0, x+q*(w/2-.045)+.05, y+E-.06, h, nat) for q in (-1, 1)]
def cerca(c, L, seed, h=.9):
    g = Random(seed); o = Obj(seed)
    for a, b in zip(L, L[1:]): seco(o, a, b, h+g.uniform(-.06, .06), g, .46)
    for i, q in enumerate(L): montinho(o, *q, .60 if 0 < i < len(L)-1 else .56, g)
    o.objeto('Muro de pedra seca', c['mur'])
def terreiro(c, cx, cy, a, b, seed, mato, arb):
    o = Obj(80+seed); o.poli([(cx+a*(1+.05*sin(5*t+seed))*cos(t), cy+b*(1+.05*sin(3*t+1))*sin(t), .008) for t in [q*pi/22 for q in range(44)]], 'trilha')
    for i, (x, y) in enumerate(mato): matinho(o, x, y, .30, 11, i+seed)
    for q in arb: arbusto(o, *q)
    o.objeto('Terra pisada e mato', c['chao'])

def casa_torre(c):
    """Casa com torre de pedra: a torre guardava a colheita e servia de refúgio e vigia."""
    r = Random(52); g = Random(61); X0, X1, Y1, H, S, ym = -3.6, 4.6, 5.0, 2.6, 1.1, 2.5; COR = 'Reboco bege'
    A.bloco(c['alv'], 'Chão da casa', X0+.1, .1, 0, X1-.1, Y1-.1, .03, 'Piso de terra')
    muro(c, 'Frente', (X0, k), (X1, k), H, [J(1.5), P(3.5), J(6.3)], COR, r, soco=.62); muro(c, 'Fundo', (X1, Y1-k), (X0, Y1-k), H, [J(2.6), J(5.6)], COR, r, soco=.62)
    muro(c, 'Leste', (X1-k, E), (X1-k, Y1-E), H, [J(2.4)], COR, r, soco=.62); muro(c, 'Oeste', (X0+k, Y1-E), (X0+k, E), H, [], COR, r, soco=.62)
    p = A.Pecas(); q = [(0, H-.01), (Y1, H-.01), (Y1, H), (ym, H+S), (0, H)]; empena(p, X0, X0+E, q, COR); empena(p, X1-E, X1, q, COR); p.objeto('Empenas', c['alv'])
    # torre: x -7.7..-3.7, y .3..4.3, três pisos
    a0, a1, b0, b1, ht = -7.7, -3.7, .3, 4.3, 6.1; o = Obj(62)
    Z = (0, 2.7, 4.4, ht); xp = a0+2.0
    andares(c, 'Torre · frente', (a0, b0+k), (a1, b0+k), Z, [P(2.0, .95, 1.8), J(2.0, .42, 3.1, 3.75), J(2.0, .6, 4.75, 5.45)], r); andares(c, 'Torre · fundo', (a1, b1-k), (a0, b1-k), Z, [J(2.0, .3, 3.1, 3.7), J(2.0, .6, 4.75, 5.45)], r)
    andares(c, 'Torre · leste', (a1-k, b0+E), (a1-k, b1-E), Z, [J(1.7, .6, 4.75, 5.45)], r); andares(c, 'Torre · oeste', (a0+k, b1-E), (a0+k, b0+E), Z, [J(1.7, .3, 3.1, 3.7), J(1.7, .6, 4.75, 5.45)], r)
    def face(a, b, vaos, z0=0):                                                              # pedra em volta das aberturas
        L = math.hypot(b[0]-a[0], b[1]-a[1]); at = lambda s: (a[0]+(b[0]-a[0])*s/L, a[1]+(b[1]-a[1])*s/L); zs = sorted({z0, ht, *[v[2] for v in vaos if v[2] > z0], *[v[3] for v in vaos]})
        for u, w in zip(zs, zs[1:]):
            m = (u+w)/2; corta = sorted((s-l/2-.06, s+l/2+.06) for s, l, p0, p1 in vaos if p0 < m < p1); cur = 0
            for lo, hi in corta+[(L, L)]:
                if lo-cur > .1: secao(o, at(cur), at(lo), w-u, g, E+.07, (-1,), False, u)
                cur = hi
    face((a0, b0+k), (a1, b0+k), [(2.0, .95, 0, 1.8), (2.0, .42, 3.1, 3.75), (2.0, .6, 4.75, 5.45)]); face((a1, b1-k), (a0, b1-k), [(2.0, .3, 3.1, 3.7), (2.0, .6, 4.75, 5.45)])
    face((a0+k, b1), (a0+k, b0), [(1.98, .3, 3.1, 3.7), (1.98, .6, 4.75, 5.45)]); face((a1-k, b0), (a1-k, b1), [(1.98, .6, 4.75, 5.45)], 3.75)
    o.em()
    for x, y in ((a0, b0), (a1, b0), (a1, b1), (a0, b1)):                                     # quinas de blocos maiores, alternados
        for i in range(14):
            z = .22+i*.44
            if x == a1 and z < 2.6 and y > b0: continue
            l = (.62, .40) if i % 2 else (.40, .62); o.bruto((x+(l[0]/2-.06)*(1 if x < -5 else -1), y+(l[1]/2-.06)*(1 if y < 2 else -1), z), (l[0], l[1], .42), g.choice(['pedra', 'pedra2', 'bloco2']), (0, 0, 0), .014, 1)
    o.objeto('Torre · pedra', c['alv'])
    p = A.Pecas(); verga(p, xp, b0, .95, 1.8); verga(p, X0+3.5, 0, 1.1, 2.0)
    for x in (a0-.10, a0+1.0, a0+2.0, a0+3.0, a1+.10): p.caixa(x-.06, b0-.42, ht-.02, x+.06, b1+.42, ht+.12, esc)
    # galeria de madeira no alto da frente
    p.objeto('Madeiras', c['alv']); folha(c, 'Porta da torre', xp-.42, b0+.15, 0, .84, 1.72, -1); folha(c, 'Porta da casa', X0+3.5-.5, .15, 0, 1.0, 1.94, -1)
    agua(c, 'Telhado · sul', (X0, 0), (X1, 0), ym, H, S, r, beiral=.38, lat=.0, **T); agua(c, 'Beirada leste', (X1, 0), (X1+.2, 0), ym, H, S, r, beiral=.38, lat=0, cume=True, passo=.2, seg=.6, caibro=0)
    agua(c, 'Telhado · norte', (X1+.2, Y1), (X0, Y1), ym, H, S, r, beiral=.32, lat=.0, cume=False, **T)
    # telhado da torre: quatro águas curtas em duas (cumeeira leste-oeste)
    agua(c, 'Torre · sul', (a0, b0), (a1, b0), 2.0, ht+.10, .85, r, beiral=.42, lat=.36, **T); agua(c, 'Torre · norte', (a1, b1), (a0, b1), 2.0, ht+.10, .85, r, beiral=.42, lat=.36, cume=False, **T)
    p = A.Pecas(); q = [(b0, ht), (b1, ht), (b1, ht+.10), ((b0+b1)/2, ht+.93), (b0, ht+.10)]; empena(p, a0, a0+E, q, PE); empena(p, a1-E, a1, q, PE); p.objeto('Torre · empenas', c['alv'])
    lajes(c, 'Soleira', X0+2.8, -.62, X0+4.2, .02, 0, r, t=.5, alt=.09)
    o = Obj(41); arado(o, 1.9, -.75, .1)
    for i, (x, y) in enumerate(((3.7, -.55), (4.2, -.35), (3.9, -1.05))): feixe(o, x, y, 0, 1.1, i+3, rx=.0, n=20)
    for i, (x, y, z, a) in enumerate(((-4.3, -.35, 0, .2), (-3.7, -.45, 0, -.3), (-4.0, -.4, .25, 1.4))): saco(o, x, y, z, a)
    for x, y, e, t in ((-7.1, -.35, 1.25, 'barro'), (-6.55, -.2, .95, 'barro2')): o.em(x, y, 0, x, e=e); talha(o, t)
    o.em(-1.95, -.6, 0); cesto(o, .27, .34, 12, False, 5); banco(o, -2.6, -2.9, .3, 1.4); o.em(); ancinho(o, 3.2, -.3); vassoura(o, .75, -.3)
    o.objeto('Arado, feixes, sacos e talhas', c['obj'])
    cerca(c, [(-7.9, .2), (-8.6, -3.4), (-6.2, -6.3), (-1.6, -6.9)], 11); cerca(c, [(.6, -6.8), (5.2, -5.9), (7.2, -2.6), (4.9, .3)], 12)
    terreiro(c, -.8, -3.3, 6.0, 3.2, 1, ((-8.9, -1.5), (-7.6, -5.6), (-3.6, -7.0), (2.9, -6.8), (6.9, -4.6), (6.6, -.6), (5.0, 3.0), (1.0, 5.4), (-2.6, 5.3), (-8.0, 3.0)), ((-8.6, 1.3, .7, 110), (5.6, 1.6, .65, 100), (-5.6, 4.9, .6, 90)))

def casa_pequena(c):
    """Casa pequena de telhado de uma água, com ramada de videira na frente e palheiro ao lado."""
    r = Random(83); X0, X1, Y1, H, S = -3.1, 3.1, 4.3, 2.15, 1.05; COR = 'Reboco claro'
    A.bloco(c['alv'], 'Chão da casa', X0+.1, .1, 0, X1-.1, Y1-.1, .03, 'Piso de terra'); st = lambda y: H+S*y/Y1
    muro(c, 'Frente', (X0, k), (X1, k), H, [J(1.15, .46, 1.3, 1.78), P(3.0, 1.05, 1.88), J(5.0, .46, 1.3, 1.78)], COR, r, soco=.62); muro(c, 'Fundo', (X1, Y1-k), (X0, Y1-k), H+S-.05, [J(3.0, .46, 2.0, 2.45)], COR, r, soco=.62)
    muro(c, 'Leste', (X1-k, E), (X1-k, Y1-E), H, [], COR, r, soco=.62); muro(c, 'Oeste', (X0+k, Y1-E), (X0+k, E), H, [J(1.9, .46, 1.3, 1.78)], COR, r, soco=.62)
    p = A.Pecas(); q = [(0, H-.01), (Y1, H-.01), (Y1, st(Y1)-.02), (0, H)]; empena(p, X0, X0+E, q, COR); empena(p, X1-E, X1, q, COR); verga(p, X0+3.0, 0, 1.05, 1.88)
    for x in (-2.7, 0.75, 2.7):                                                                # ramada
        viga(p, (x, -2.3, 0), (x, -2.3, 2.1), .12, .12, nat); viga(p, (x, -2.45, 2.12), (x, .02, 2.04), .10, .11, esc)
    for y in (-2.3, -1.55, -.8): viga(p, (-3.1, y, 2.22), (3.1, y, 2.22), .07, .08, nat)
    p.objeto('Empenas e ramada', c['alv']); folha(c, 'Porta', X0+3.0-.47, .15, 0, .94, 1.82, -1)
    agua(c, 'Telhado', (X0, 0), (X1, 0), Y1, H, S, r, beiral=.34, lat=.2, **T)
    lajes(c, 'Soleira', X0+2.4, -.55, X0+3.6, .02, 0, r, t=.5, alt=.08)
    o = Obj(71); g = Random(7)
    for x in (-2.7, 2.7): o.em(); o.tubo([(x+.15, -2.35, 0), (x+.08, -2.32, .9), (x+.02, -2.3, 1.7), (x*.8, -1.9, 2.26)], .045, 'madeira2', 5, .02)
    for i in range(20): x, y = g.uniform(-2.9, 2.9), g.uniform(-2.3, -.5); folhagem(o, [(x, y, 2.28), (x+.2, y+.1, 2.30), (x, y-.1, 2.18)], i*13, 13, (.30, .24, .07), (.15, .25))
    o.objeto('Videira da ramada', c['obj'])
    # palheiro redondo com esteio
    o = Obj(72); o.em(4.75, 1.6); o.torno([(1.15, 0), (1.28, .55), (1.10, 1.25), (.62, 1.9), (.12, 2.35), (0, 2.36)], 14, 'palha', 4); o.tubo([(0, 0, 2.2), (.02, 0, 2.95)], .05, 'madeira2', 6)
    o.torno([(1.20, .95), (1.235, .99), (1.20, 1.03)], 14, 'corda')
    for i in range(26): a = i*2.4; q = 1.2+.25*g.random(); o.tubo([(q*cos(a), q*sin(a), .02), (q*cos(a+.2)*1.12, q*sin(a+.2)*1.12, .03)], .014, 'palha2', 3)
    o.objeto('Palheiro', c['obj'])
    o = Obj(73); o.em(-1.7, -1.35, 0, .2); mesa(o, 1.15, .62, .74, 6); banco(o, -1.7, -2.0, .15, 1.1)
    for x, y, e, t in ((2.45, -.4, 1.15, 'barro'), (1.85, -.35, .85, 'barro2')): o.em(x, y, 0, x, e=e); talha(o, t)
    o.em(-1.85, -1.3, .74, e=.7); pote(o); o.em(-1.4, -1.4, .74, e=.62); hidria(o); o.em(-2.65, -.42, 0); cesto(o, .25, .32, 12, False, 8); o.em(); vassoura(o, .6, -.3); o.objeto('Mesa, banco e vasos', c['obj'])
    cerca(c, [(-3.3, 3.7), (-6.4, 2.6), (-6.7, -2.2), (-4.4, -5.0), (-1.1, -5.5)], 21, .85); cerca(c, [(.9, -5.5), (4.6, -4.6), (6.5, -1.2)], 22, .85)
    terreiro(c, 0, -2.7, 4.9, 2.6, 2, ((-6.9, .4), (-5.6, -4.1), (-2.7, -5.8), (2.8, -5.6), (6.0, -3.0), (3.4, 4.0), (0, 4.6), (-3.6, 4.4)), ((-5.7, 1.3, .7, 110), (6.4, 3.1, .6, 90), (-4.9, -1.2, .5, 70)))
    # horta pequena junto ao muro
    o = Obj(74); q = Random(4)
    for j in range(3): [alface(o, -5.7+.42*i, -1.9-j*.5, .0, .17, q) for i in range(4)] if j < 2 else [touceira(o, -5.5+.3*i, -2.95, 0, .42, q) for i in range(5)]
    o.objeto('Horta', c['obj'])

PR.nova_base()
IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); MAT = mat_atlas('Objetos da aldeia', IMG, .85)
c, _ = aldeia(); s = c['s']; col = c['col']; bpy.context.window.scene = s; bpy.context.view_layer.update()
# a peça aprovada: junta casa e muro, separa o chão da casa do chão do santuário e leva poço e santuário para o próprio pivô
def junta(nome, cols):
    n = A.colecao(nome, col)
    for q in cols:
        for o in list(q.objects): q.objects.unlink(o); n.objects.link(o)
        if q.name in [x.name for x in col.children]: col.children.unlink(q)
    return n
junta('CasaA', [c['alv'], c['cob'], c['mur']]); junta('VidaA', [c['obj']])
def novo(l):
    a, b = A.colecao('Casa'+l, col), A.colecao('Vida'+l, col); ch = A.colecao('Chao'+l, col); return dict(c, alv=a, cob=a, mur=a, obj=b, chao=ch)
cb = novo('B'); casa_torre(cb); cc = novo('C'); casa_pequena(cc)
bpy.context.view_layer.update(); vestir(c)
def desloca(colecao, dx, dy):
    for o in colecao.all_objects: o.data.transform(Matrix.Translation((-dx, -dy, 0)))
desloca(c['poc'], 2.1, -4.5); desloca(c['san'], 17, -3)
ch = c['chao']; ch.name = 'ChaoA'; o = ch.objects[0]; o2 = bpy.data.objects.new('Chão do santuário', o.data.copy()); cs = A.colecao('ChaoS', col); cs.objects.link(o2)
for ob, fora in ((o, lambda x: x > 12), (o2, lambda x: x <= 12)):
    b = bmesh.new(); b.from_mesh(ob.data); bmesh.ops.delete(b, geom=[f for f in b.faces if fora(f.calc_center_median().x)], context='FACES'); b.to_mesh(ob.data); b.free()
desloca(cs, 17, -3)
exportar(c, 'aldeia.glb')
print('INFO', {g.name: sum(len(p.vertices)-2 for o in g.all_objects for p in o.data.polygons) for g in col.children})
