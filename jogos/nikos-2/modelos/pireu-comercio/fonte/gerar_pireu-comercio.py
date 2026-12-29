"""Porto de comércio do Pireu (D-177): colunata do trigo, colunata do mercado, templo, bancas, mesa do cambista, chão de lajes, marco, molhe de pedra e carga.
Não há prancha própria destas peças: é proposta, sobre os estudos de volume do Pireu. Medidas do jogo; frente em -Y (mar), base em 0.
  blender.exe -b --factory-startup --python fonte/gerar_pireu-comercio.py -- <pasta entregas>"""
import sys
from pathlib import Path
ENT = Path(sys.argv[-1]); MEU = Path(__file__).resolve().parents[1]; ORI = ENT/'aldeia-do-norte/blender/fonte/gerar_aldeia.py'
__file__ = str(ORI); exec(compile(ORI.read_text(encoding='utf-8').split('PR.nova_base()')[0], str(ORI), 'exec'))
SAIDA = MEU; PR.OUT = SAIDA
_v = (ENT/'quarteiroes-plano/blender/fonte/gerar_vida_de_bairro.py').read_text(encoding='utf-8'); exec(_v[_v.index('def exportar('):_v.index('def cena(')].replace('export_extras=False', "export_extras=False, export_image_format='JPEG', export_jpeg_quality=86"))   # imagens menores
T = dict(passo=.38, seg=.6, caibro=.7, cheio=True); nat, esc = 'Madeira natural', 'Madeira escurecida'
[CORES.pop(q, 0) for q in ('flor', 'brasa', 'rio', 'mosto')]; [CORES.pop(q, 0) for q in ('alface', 'alface2', 'alho', 'couve2', 'tijolo')]; CORES.update(azul='3F6684', rubro='A8452F', creme='F0E2C0', uva='4A2B52', uva2='6C3D6B', azeitona='66702F', azeitona2='43313B'); print('cores', len(CORES)); PR.nova_base(); IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); MAT = mat_atlas('Objetos do porto', IMG, .85)
c = cena('porto'); col = c['col']; s = c['s']; bpy.context.window.scene = s
for q in list(col.children): col.children.unlink(q)
def grupo(n): g = A.colecao(n, col); c.update(alv=g, cob=g, obj=g); return g
def coluna(o, x, y, z, h, R=.27, base=False, n=18):
    """Coluna dórica: caneluras, leve engrossada no meio, equino e ábaco."""
    o.em(x, y, z); hf = h-.30; vs, fs, uv = [], [], []; NZ = 5; N = n*2
    for j in range(NZ+1):
        t = j/NZ; r = R*(1-.21*t+.05*sin(pi*t)); vs += [(r*(1 if i % 2 else .915)*cos(2*pi*i/N), r*(1 if i % 2 else .915)*sin(2*pi*i/N), hf*t) for i in range(N)]
    for j in range(NZ):
        for i in range(N):
            q = (i+1) % N; a = (i % 9)/9; b = a+1/9; fs.append((j*N+i, j*N+q, j*N+N+q, j*N+N+i)); uv.append([(a, j/NZ), (b, j/NZ), (b, (j+1)/NZ), (a, (j+1)/NZ)])
    o.add(vs, fs, 'face', uv, True); o.torno([(R*.79, hf), (R*.84, hf+.04), (R*1.18, hf+.15), (R*1.22, hf+.17)], n, 'face', 3); o.caixa((0, 0, h-.065), (R*2.6, R*2.6, .13), 'face'); o.em()
def placas(o, x0, x1, y0, y1, z, h, g, m=1.15, cel=('bloco', 'marmore', 'bloco2')):
    """Piso de blocos com junta fina."""
    nx, ny = max(1, round((x1-x0)/m)), max(1, round((y1-y0)/m))
    for i in range(nx):
        for j in range(ny): w, d = (x1-x0)/nx, (y1-y0)/ny; o.caixa((x0+(i+.5)*w, y0+(j+.5)*d, z+h/2+g.uniform(-.004, .004)), (w-.016, d-.016, h), g.choice(cel))
def blocos(o, a, b, z0, z1, esp, g, hf=.42, vaos=(), cel=('bloco', 'marmore', 'bloco2')):
    """Parede de pedra aparelhada em fiadas desencontradas; vaos: [s0, s1, z1]."""
    D = math.hypot(b[0]-a[0], b[1]-a[1]); o.em(a[0], a[1], 0, math.atan2(b[1]-a[1], b[0]-a[0])); n = max(1, round((z1-z0)/hf)); h = (z1-z0)/n
    for i in range(n):
        z = z0+i*h; seg = [(0, D)]
        for s0, s1, t in vaos:
            if z+h/2 < t: seg = [q for u, v in seg for q in ((u, min(v, s0)), (max(u, s1), v)) if q[1]-q[0] > .05]
        for u, v in seg:
            m = max(1, round((v-u)/1.05)); w = (v-u)/m; cortes = [u]+([u+w*(k+.5) for k in range(m)] if i % 2 else [u+w*(k+1) for k in range(m-1)])+[v]
            for p0, p1 in zip(cortes, cortes[1:]): o.caixa(((p0+p1)/2, 0, z+h/2), (p1-p0-.012, esp+g.uniform(-.012, .012), h-.012), g.choice(cel))
    o.em()
def friso(o, a, b, z, esp, passo=.92):
    """Arquitrave, tríglifos azuis sobre fundo claro e cornija, de a até b."""
    D = math.hypot(b[0]-a[0], b[1]-a[1]); o.em(a[0], a[1], z, math.atan2(b[1]-a[1], b[0]-a[0])); o.caixa((D/2, 0, .17), (D, esp, .34), 'face'); o.caixa((D/2, 0, .365), (D+.04, esp+.06, .05), 'rubro'); o.caixa((D/2, 0, .56), (D, esp-.02, .34), 'creme')
    n = max(2, round(D/passo))
    for k in range(n+1):
        for q in (-.075, 0, .075): o.caixa((min(max(k*D/n, .11), D-.11)+q, -esp/2-.012, .56), (.055, .04, .33), 'azul')
    o.caixa((D/2, -.05, .77), (D+.18, esp+.28, .09), 'face'); o.em()
def pilha(o, x, y, n, g, z=0, cel=('saco', 'saco2')):
    k = 0
    for cam in range(3):
        for i in range(n-cam): saco(o, x+(i-(n-cam-1)/2)*.62, y+g.uniform(-.03, .03), z+cam*.24, pi/2+g.uniform(-.12, .12), cel=g.choice(cel)); k += 1
def stoa(nome, W, D, nc, H, seed):
    """Colunata: frente aberta de colunas, fundo e lados de pedra, telhado de duas águas."""
    c.update(alv=grupo(nome), cob=col.children[nome], obj=col.children[nome]); g = Random(seed); X, Y = W/2, D/2; o = Obj(seed); b = .18
    o.caixa((0, 0, b/2-.03), (W+.5, D+.5, b-.02), 'pedra2'); placas(o, -X-.1, X+.1, -Y-.1, Y+.1, .02, b-.02, g); o.objeto('Piso', c['alv']); o = Obj(seed+1)
    blocos(o, (-X+.18, Y-.2), (X-.18, Y-.2), b, H+.35, .36, g); blocos(o, (-X+.2, Y-.38), (-X+.2, -Y+1.6), b, H+.35, .36, g); blocos(o, (X-.2, -Y+1.6), (X-.2, Y-.38), b, H+.35, .36, g); o.objeto('Paredes', c['alv']); o = Obj(seed+2)
    for i in range(nc): coluna(o, -X+.34+(W-.68)*i/(nc-1), -Y+.36, b, H-b)
    o.objeto('Colunas', c['alv']); o = Obj(seed+3); friso(o, (-X, -Y+.36), (X, -Y+.36), H, .5)
    for q in (-1, 1): o.caixa((q*(X-.2), -Y+1.05, H+.17), (.36, 1.2, .34), 'face')
    [o.caixa((q*(X-.2), 0, H+.55), (.38, D-.3, .42), 'bloco') for q in (-1, 1)]; o.caixa((0, Y-.2, H+.55), (W-.1, .38, .42), 'bloco'); o.objeto('Friso', c['alv'])
    p = A.Pecas(); zt, S = H+.80, D/2*.40; [empena(p, x0, x0+.32, [(-Y+.1, zt-.06), (Y-.02, zt-.06), (0, zt+S-.02)], OCRE) for x0 in (-X+.04, X-.36)]
    for i in range(nc): x = -X+.34+(W-.68)*i/(nc-1); viga(p, (x, -Y+.3, H+.55), (x, Y-.3, H+.55), .20, .24, esc)
    p.objeto('Vigas', c['alv']); r = Random(seed); agua(c, 'Telhado · frente', (-X, -Y), (X, -Y), Y, zt, S, r, beiral=.30, lat=.22, **T); agua(c, 'Telhado · fundo', (X, Y), (-X, Y), Y, zt, S, r, beiral=.30, lat=.22, cume=False, **T); return c['alv'], g, b
def pesada(o, x, y, z):                                                                         # mesa de pedra das medidas, com três cavidades
    o.em(x, y, z); [o.bruto((q*.75, 0, .38), (.24, .62, .76), 'bloco2', jit=.008) for q in (-1, 1)]; o.bruto((0, 0, .84), (2.1, .82, .17), 'marmore', jit=.006)
    for i, r0 in enumerate((.25, .19, .14)): o.em(x-.62+i*.6, y, z+.926); o.torno([(r0+.05, 0), (r0+.045, .02), (r0, .02), (r0*.8, .004), (0, .003)], 14, 'marmore2', 2); o.torno([(r0*.8, .008), (0, .03)], 10, 'grao')
    o.em()
def tigela(o, x, y, z, R, cel): o.em(x, y, z); o.torno([(R*.55, 0), (R, R*.6), (R*.93, R*.6)], 12, 'barro'); o.torno([(R*.93, R*.52), (R*.5, R*.8), (0, R*.92)], 10, cel); o.em()
OCRE = next(q for q in A.CORES if q.startswith('Reboco'))
# ---- colunata do trigo
G, g, b = stoa('StoaTrigo', 18, 6.6, 8, 3.3, 11); o = Obj(21)
for x in (-6.9, -4.3, 4.6, 7.0): pilha(o, x, 2.35, 3, g, b)
pilha(o, 1.6, 2.4, 2, g, b); pesada(o, -1.2, 1.1, b)
for i, x in enumerate((-2.6, 2.7, 3.45)): o.em(x, 1.35-.3*(i > 0), b, e=1.5); cesto(o, .24, .24, 14, False, i); o.torno([(.21, .2), (.12, .29), (0, .33)], 12, 'grao')
for i, (x, y) in enumerate(((-8.15, 1.1), (-8.1, .2), (8.15, 1.0))): o.em(x, y, b, i, e=1.0); talha(o, 'barro2' if i % 2 else 'barro')
o.objeto('Trigo à venda', G)
# ---- colunata do mercado
G, g, b = stoa('StoaMercado', 15, 5.6, 7, 3.1, 12); o = Obj(22)
for x in (-4.8, 0, 4.8): o.em(); o.caixa((x, .95, b+.74), (2.7, .8, .07), 'madeira'); [o.caixa((x+u*1.2, .95+v*.28, b+.36), (.09, .09, .72), 'madeira2') for u in (-1, 1) for v in (-1, 1)]
for i, cl in enumerate(('vermelho', 'linho', 'azul', 'la', 'uva2', 'creme')): o.em(-5.8+i*.40, .95, b+.86, pi/2); o.torno([(0, -.3), (.1, -.3)], 6, cl); o.tubo([(-.32, 0, 0), (.32, 0, 0)], .125, cl, 9)
for i in range(3): o.em(-5.5+i*.55, .98, b+1.06, pi/2); o.tubo([(-.32, 0, 0), (.32, 0, 0)], .115, ('azul', 'vermelho', 'linho')[i], 9)
for i in range(7): o.em(-1.1+i*.36, .86+.2*(i % 2), b+.78, i, e=.42+.1*(i % 3)); (hidria if i % 3 else pote)(o)
for i, cl in enumerate(('azeitona', 'uva', 'grao', 'azeitona2')): tigela(o, 3.9+i*.58, .95, b+.78, .23, cl)
for i, x in enumerate((-6.6, -3.0, -2.2, 2.4, 3.0, 6.5)): o.em(x, 2.0, b, i, e=.95); (talha(o, 'barro2') if i % 2 else cesto(o, .30, .34, 14, i % 4 == 0, i))
o.objeto('Mercadorias', G)
# ---- templo: quatro colunas na frente, sala fechada
G = grupo('Templo'); g = Random(5); X, Y = 3.7, 5.7; o = Obj(31)
for i in range(3): placas(o, -X-.72+.36*i, X+.72-.36*i, -Y-.72+.36*i, Y+.72-.36*i, .2*i, .2, g, 1.3)
o.objeto('Degraus', G); o = Obj(32); b, H = .6, 4.4
blocos(o, (-X+.55, -2.7), (X-.55, -2.7), b, H, .4, g, .48, [(X-.55-.78, X-.55+.78, 3.15)]); blocos(o, (X-.55, Y-.4), (-X+.55, Y-.4), b, H, .4, g, .48); [blocos(o, (q*(X-.55), -2.9), (q*(X-.55), Y-.2), b, H, .4, g, .48) for q in (-1, 1)]
[o.caixa((q*(X-.55), -3.05, (b+H)/2), (.5, .5, H-b), 'face') for q in (-1, 1)]; [o.caixa((q*.88, -2.93, b+1.3), (.2, .1, 2.6), 'face') for q in (-1, 1)]; o.caixa((0, -2.94, b+2.66), (2.1, .14, .2), 'face'); o.objeto('Paredes', G)
o = Obj(33)
p = A.Pecas(); [p.caixa(q*.39-.37, -2.74, b, q*.39+.37, -2.66, b+2.54, nat) for q in (-1, 1)]; [p.caixa(q*.39-.35, -2.78, b+z, q*.39+.35, -2.73, b+z+.1, esc) for q in (-1, 1) for z in (.2, 1.2, 2.2)]; p.objeto('Porta', G)
for x in (-X+.42, -1.12, 1.12, X-.42): coluna(o, x, -Y+.45, b, H-b, .33, n=20)
o.objeto('Colunas', G); o = Obj(34)
friso(o, (-X, -Y+.45), (X, -Y+.45), H, .62, .82); friso(o, (X, Y-.4), (-X, Y-.4), H, .5, .82); friso(o, (X-.3, -Y+.2), (X-.3, Y-.2), H, .56, .82); friso(o, (-X+.3, Y-.2), (-X+.3, -Y+.2), H, .56, .82)
o.caixa((0, 0, H+.45), (2*X-.7, 2*Y-.8, .06), 'madeira2'); S = 1.25; zt = H+.82
for y, q in ((-Y+.42, -1), (Y-.42, 1)):
    o.poli([(-X+.1, y, zt), (X-.1, y, zt), (0, y, zt+S-.03)][::-q], 'azul')
    for s in (-1, 1): a = math.atan2(S, X); o.caixa((s*X/2, y+q*.16, zt+S/2+.02), (math.hypot(X, S)+.1, .46, .13), 'face', (0, s*a, 0))
    o.em(0, y+q*.05, zt+.44, 0, pi/2); o.torno([(.30, -.03), (.30, .03), (.24, .05), (0, .05)] if q < 0 else [(.30, .03), (.30, -.03), (.24, -.05), (0, -.05)], 18, 'rubro'); o.em()
for x, y in ((-X-.1, -Y+.1), (X+.1, -Y+.1), (0, -Y+.1), (-X-.1, Y-.1), (X+.1, Y-.1), (0, Y-.1)): z = zt+.16+(S if x == 0 else 0); o.em(x, y, z); o.caixa((0, 0, .05), (.24, .24, .1), 'face'); [o.tubo([(0, 0, .08), (.10*k, 0, .26), (.15*k, 0, .38-.06*abs(k))], .035, 'rubro' if k else 'face', 5, .015) for k in (-2, -1, 0, 1, 2)]
o.em(); o.objeto('Friso e frontões', G); r = Random(8); c.update(alv=G, cob=G, obj=G)
agua(c, 'Telhado oeste', (-X, Y), (-X, -Y), X, zt+.05, S, r, beiral=.26, lat=.0, **T); agua(c, 'Telhado leste', (X, -Y), (X, Y), X, zt+.05, S, r, beiral=.26, lat=.0, cume=False, **T)
# ---- bancas de rua (3 x 1,9), com toldo de pano
def banca(nome, cores, seed):
    G = grupo(nome); o = Obj(seed)
    for x in (-1.45, 1.45):
        for y, h in ((-.85, 2.05), (.85, 2.55)): o.tubo([(x, y, 0), (x, y, h)], .05, 'madeira2', 7)
    o.tubo([(-1.55, -.85, 2.03), (1.55, -.85, 2.03)], .035, 'madeira'); o.tubo([(-1.55, .85, 2.53), (1.55, .85, 2.53)], .035, 'madeira')
    for i in range(8):
        x0, x1 = -1.62+i*.405, -1.62+(i+1)*.405; P = [(-1.1, 1.93), (-.85, 2.08), (-.3, 2.14), (.3, 2.27), (.9, 2.58)]; cl = cores[i % 2]
        for (y0, z0), (y1, z1) in zip(P, P[1:]): o.poli([(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)], cl); o.poli([(x0, y1, z1-.012), (x1, y1, z1-.012), (x1, y0, z0-.012), (x0, y0, z0-.012)], cl)
        o.poli([(x0, -1.1, 1.93), ((x0+x1)/2, -1.13, 1.72), (x1, -1.1, 1.93)], cl); o.poli([(x1, -1.11, 1.93), ((x0+x1)/2, -1.14, 1.72), (x0, -1.11, 1.93)], cl)
    o.caixa((0, -.25, .80), (2.8, 1.0, .07), 'madeira'); [o.caixa((u*1.25, -.25+v*.38, .39), (.09, .09, .78), 'madeira2') for u in (-1, 1) for v in (-1, 1)]; o.caixa((0, -.72, .45), (2.6, .03, .5), 'linho'); return G, o
G, o = banca('BancaPeixe', ('azul', 'la'), 41); r = Random(41)
for k in range(3):
    x0 = -.92+k*.92; o.em(x0, -.25, .845); o.caixa((0, 0, .03), (.80, .82, .05), 'vime')
    for i in range(6):
        o.em(x0-.27+.11*i, -.25+.05*(i % 2), .90, pi/2+r.uniform(-.14, .14), 0, 0); l = .30 if k < 2 else .22; cl = ('metal', 'marmore2', 'rubro')[k]
        vs = [(-l, 0, 0), (-l*.3, .055, 0), (l*.5, .045, 0), (l, 0, 0), (l*.5, -.045, 0), (-l*.3, -.055, 0), (0, 0, .055), (0, 0, -.02)]; o.add(vs, [(a, (a+1) % 6, 6) for a in range(6)]+[((a+1) % 6, a, 7) for a in range(6)], cl); o.add([(-l+.02, 0, .01), (-l-.09, .06, .01), (-l-.09, -.06, .01)], [(0, 1, 2)], cl)
o.em(1.95, .1, 0, e=1.1); cesto(o, .26, .30, 14, False, 7); o.objeto('Banca de peixe', G)
G, o = banca('BancaCereais', ('vermelho', 'creme'), 42)
for i, cl in enumerate(('grao', 'palha', 'folha', 'azeitona', 'uva')): tigela(o, -1.08+i*.54, -.38, .84, .24, cl); tigela(o, -.82+i*.5, .04, .84, .17, ('azeitona2', 'grao', 'creme', 'palha', 'folha')[i])
saco(o, -1.9, -.1, 0, 1.2); saco(o, -1.86, .5, 0, 1.5, cel='saco2'); o.objeto('Banca de cereais e frutas', G)
G = grupo('MesaCambista'); o = Obj(43); o.caixa((0, 0, .72), (1.5, .72, .07), 'madeira'); [o.caixa((u*.62, v*.26, .35), (.08, .08, .7), 'madeira2') for u in (-1, 1) for v in (-1, 1)]; o.caixa((0, 0, .765), (1.0, .5, .012), 'vermelho'); r = Random(43)
for i in range(16): o.em(-.42+.11*(i % 8), -.14+.13*(i//8), .772); o.torno([(.034, 0), (.034, .012*(1+i % 4)), (0, .012*(1+i % 4))], 8, 'polir' if i % 5 else 'grao')
o.em(.38, .12, .76); o.tubo([(0, 0, 0), (0, 0, .42)], .012, 'metal'); o.tubo([(-.17, 0, .40), (.17, 0, .40)], .009, 'metal')
for q in (-1, 1): o.em(.38+q*.16, .12, .76); [o.tubo([(0, 0, .40), (.06*cos(a), .06*sin(a), .16)], .003, 'corda', 3) for a in (0, 2.1, 4.2)]; o.torno([(0, .135), (.05, .14), (.075, .16), (.068, .16), (0, .145)], 10, 'metal')
o.em(); banco(o, 0, .85, 0, .9); arca(o, -1.15, .5, .2); o.objeto('Mesa do cambista', G)
# ---- praça de lajes gastas, 16 x 15, e marco do porto
G = grupo('Praca'); o = Obj(51); g = Random(51); y = -7.4
o.poli([(8.1*(1+.03*sin(5*t))*(abs(cos(t))**.28)*(1 if cos(t) > 0 else -1), 7.7*(1+.03*sin(4*t))*(abs(sin(t))**.28)*(1 if sin(t) > 0 else -1), .012) for t in [k*pi/32 for k in range(64)]], 'trilha')
while y < 7.3:
    h = g.uniform(.95, 1.35); h = 7.4-y if 7.4-y-h < .6 else h; x = -7.8+g.uniform(0, .3)
    while x < 7.6:
        w = g.uniform(.9, 1.9); w = 7.8-x if 7.8-x-w < .6 else w; k = lambda: g.uniform(.012, .055); borda = abs(x+w/2) > 6.8 or abs(y+h/2) > 6.5
        if not (borda and g.random() < .34): z = .030+g.uniform(0, .008); o.poli([(x+k(), y+k(), z), (x+w/2, y+k(), z), (x+w-k(), y+k(), z), (x+w-k(), y+h-k(), z), (x+w/2, y+h-k(), z), (x+k(), y+h-k(), z)], g.choice(('bloco2', 'pedra2', 'marmore2', 'pedra2')))
        x += w
    y += h
o.objeto('Lajes da praça', G); G = grupo('Marco'); o = Obj(52); o.bruto((0, 0, .5), (.46, .2, 1.1), 'marmore', jit=.008); [o.caixa((-.12+.06*(i % 5), -.105, .86-.09*(i//5)), (.034, .012, .05 if i % 3 else .03), 'rubro') for i in range(14)]; o.bruto((0, 0, .04), (.7, .42, .16), 'pedra', jit=.02); o.objeto('Marco do porto', G)
# ---- molhe: módulo de 6 u de pedras grandes, topo calçado
G = grupo('Molhe'); o = Obj(61); g = Random(61); o.caixa((0, 0, -.55), (6, 4.6, 1.7), 'pedra')
for i in range(5): placas(o, -3+i*1.2, -1.8+i*1.2, -2.3, 2.3, .28, .09, g, 1.15, ('bloco2', 'pedra2', 'pedra'))
for lado in (-1, 1):
    for n, (d, z, s) in enumerate(((2.6, .0, 1.05), (3.3, -.45, 1.3), (4.1, -.85, 1.35))):
        for i in range(6): q = g.uniform(.78, 1.15)*s; o.em(); o.bruto((-2.5+i+g.uniform(-.2, .2), lado*(d+g.uniform(-.2, .2)), z+g.uniform(-.12, .1)), (q, q*.86, q*.72), 'pedra2' if (i+n) % 3 else 'bloco2', (g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(0, 3)), .05, 1)
o.objeto('Molhe de pedra', G)
G = grupo('Fardo'); o = Obj(71); saco(o, 0, 0, 0, 0); o.objeto('Saco de trigo', G); G = grupo('CargaCais'); o = Obj(72); r = Random(72); pilha(o, 0, .1, 3, r); o.em(1.35, 0, 0, .4); talha(o); o.em(1.95, .2, 0, 1); talha(o, 'barro2'); o.objeto('Carga no cais', G)
# ---- vela meio recolhida, para um navio que chega (verga em z = 0)
G = grupo('Vela'); o = Obj(81); nx, nz = 12, 8; f = lambda i, j: ((i/nx-.5)*(6.2-.5*j/nz), -1.15*sin(pi*min(1, j/nz*.92))*(1-.35*abs(i/nx-.5)*2), -4.6*j/nz+.35*(j/nz)*cos(pi*(i/nx-.5)))
for i in range(nx):
    for j in range(nz): P = [f(i, j), f(i+1, j), f(i+1, j+1), f(i, j+1)]; cl = 'rubro' if j in (3, ) else ('creme' if (i//3) % 2 else 'la'); o.add(P, [(0, 1, 2, 3)], cl); o.add([(a, y+.02, z) for a, y, z in P], [(3, 2, 1, 0)], cl)
o.objeto('Vela', G)
bpy.context.view_layer.update(); vestir(c); exportar(c, 'pireu-comercio.glb')
print('INFO', {g.name: sum(len(p.vertices)-2 for o in g.all_objects for p in o.data.polygons) for g in col.children})
