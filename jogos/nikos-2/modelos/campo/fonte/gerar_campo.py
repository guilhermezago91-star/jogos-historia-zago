"""Peças do campo (pranchas "Vinhas e campos de cereais da Ática" e "Olival, fazenda e curral na Ática"; D-176): curral de pedra seca com grade de madeira e telheiro,
muro baixo de roça (módulo de 6 u), feixe em pé, monte de feixes, foice, cajado e moringa. Frente em -Y, base em 0.
  blender.exe -b --factory-startup --python fonte/gerar_campo.py -- <pasta entregas>"""
import sys
from pathlib import Path
ENT = Path(sys.argv[-1]); MEU = Path(__file__).resolve().parents[1]; ORI = ENT/'aldeia-do-norte/blender/fonte/gerar_aldeia.py'
__file__ = str(ORI); exec(compile(ORI.read_text(encoding='utf-8').split('PR.nova_base()')[0], str(ORI), 'exec'))
SAIDA = MEU; PR.OUT = SAIDA
_v = (ENT/'quarteiroes-plano/blender/fonte/gerar_vida_de_bairro.py').read_text(encoding='utf-8'); exec(_v[_v.index('def exportar('):_v.index('def cena(')].replace('export_extras=False', "export_extras=False, export_image_format='JPEG', export_jpeg_quality=86"))   # imagens menores
T = dict(passo=.38, seg=.6, caibro=.7, cheio=True); nat, esc = 'Madeira natural', 'Madeira escurecida'
PR.nova_base(); IMG = atlas(); QUENTE = quentes(); QUENTE['cal'] = cal(); MAT = mat_atlas('Objetos do campo', IMG, .85)
c = cena('campo'); col = c['col']; s = c['s']; bpy.context.window.scene = s
for q in list(col.children): col.children.unlink(q)
def grupo(n): g = A.colecao(n, col); c.update(alv=g, cob=g, obj=g); return g
# ---- curral: 18 x 11, porteira na frente (sul), telheiro no canto noroeste
g = grupo('Curral'); o = Obj(5); gs = Random(19); PT = [(-1.3, -5.5), (-8.7, -5.2), (-9.1, 0), (-8.6, 5.3), (0, 5.7), (8.8, 5.2), (9.1, -.3), (8.5, -5.4), (1.5, -5.6)]
for a, b in zip(PT, PT[1:]): seco(o, a, b, .62, gs, .50)
o.objeto('Curral · muro', g); o = Obj(6)
for i, (a, b) in enumerate(zip(PT, PT[1:])):                                                     # moirões e duas varas por cima do muro, como na prancha
    L = math.hypot(b[0]-a[0], b[1]-a[1]); n = max(1, round(L/2.4)); at = lambda k: (a[0]+(b[0]-a[0])*k/n, a[1]+(b[1]-a[1])*k/n)
    for k in range(n+(i == len(PT)-2)):
        x, y = at(k); o.em(); h = 1.36+gs.uniform(-.04, .06); o.tubo([(x, y, 0), (x+gs.uniform(-.03, .03), y, h)], .085, 'madeira2', 7, .07)
    for k in range(n):
        p0, p1 = at(k), at(k+1); d = ((p1[0]-p0[0])/L*n*.05, (p1[1]-p0[1])/L*n*.05)
        for z in (.86, 1.17): o.tubo([(p0[0]-d[0], p0[1]-d[1], z+gs.uniform(-.03, .03)), ((p0[0]+p1[0])/2, (p0[1]+p1[1])/2, z+gs.uniform(-.02, .02)), (p1[0]+d[0], p1[1]+d[1], z+gs.uniform(-.03, .03))], .045, 'madeira' if k % 2 else 'madeira2', 6, .038)
# porteira aberta para dentro
o.em(-1.3, -5.45, 0, 1.15)
for z in (.25, .60, .95, 1.2): o.tubo([(.08, 0, z), (2.5, 0, z)], .038, 'madeira', 6, .033)
for x in (.14, 1.3, 2.44): o.caixa((x, .05, .72), (.09, .05, 1.12), 'madeira2')
o.tubo([(.14, .06, .2), (2.44, .06, 1.2)], .03, 'madeira2', 5); o.objeto('Curral · grade e porteira', g)
p = A.Pecas(); r = Random(4)                                                                     # telheiro
for x in (-8.0, -5.4, -2.8): viga(p, (x, 2.55, 0), (x, 2.55, 1.95), .15, .15, nat); viga(p, (x, 5.0, 0), (x, 5.0, 2.5), .15, .15, nat); viga(p, (x, 2.2, 1.92), (x, 5.2, 2.56), .11, .12, esc)
p.caixa(-8.2, 2.47, 1.90, -2.6, 2.63, 2.02, esc); p.objeto('Telheiro · madeira', g); agua(c, 'Telheiro', (-8.1, 2.5), (-2.7, 2.5), 2.6, 2.02, .55, r, beiral=.34, lat=.12, cume=False, **T)
o = Obj(7); q = Random(2); o.em(-5.4, 4.0); o.torno([(1.7, 0), (1.5, .16), (.9, .26), (0, .30)], 14, 'palha', 3)
for x, y, rz in ((3.2, 1.2, .1), (4.4, -2.9, 1.4)): o.em(x, y, 0, rz); [o.bruto((0, u*.32, .24), (1.9, .12, .46), 'pedra2', jit=.012) for u in (-1, 1)]; [o.bruto((u*.92, 0, .24), (.13, .6, .46), 'pedra', jit=.012) for u in (-1, 1)]; o.caixa((0, 0, .12), (1.8, .56, .1), 'pedra'); o.poli([(-.86, -.27, .36), (.86, -.27, .36), (.86, .27, .36), (-.86, .27, .36)], 'rio' if x < 4 else 'palha')
for i in range(14): a = i*2.4; R = 1.8+.3*q.random(); o.em(-5.4, 4.0); o.tubo([(R*cos(a), R*sin(a)*.8, .02), (R*cos(a+.3), R*sin(a+.3)*.8, .03)], .016, 'palha2', 3)
o.objeto('Cochos e palha', g)
g = grupo('CurralChao'); o = Obj(80); o.poli([(8.6*(abs(cos(t))**.5)*(1 if cos(t) > 0 else -1), 5.1*(abs(sin(t))**.5)*(1 if sin(t) > 0 else -1), .008) for t in [k*pi/22 for k in range(44)]], 'trilha')
o.poli([(-1.6, -5.2, .010), (-2.2, -8.2, .010), (2.4, -8.2, .010), (1.8, -5.2, .010)], 'trilha')
for i, (x, y) in enumerate(((-9.5, -2), (-9.4, 3), (-5, 6.1), (3, 6.1), (9.4, 2.5), (9.3, -3), (5, -6), (-5, -5.9), (-2.1, -6.0), (2.3, -6.1))): matinho(o, x, y, .32, 11, i)
[pedra_solta(o, *q) for q in ((-9.7, -5.0, .6, 1), (9.6, 5.0, .7, 2), (6.4, -6.2, .4, 3), (-7.0, 6.3, .5, 4))]; o.objeto('Chão do curral', g)
# ---- módulo de muro baixo
g = grupo('MuroRoca'); o = Obj(9); seco(o, (-3, 0), (3, 0), .66, Random(23), .50); o.objeto('Muro de roça', g)
g = grupo('Feixe'); o = Obj(10); feixe(o, 0, 0, 0, 1.15, 3, n=20); o.objeto('Feixe', g)
g = grupo('Foice'); o = Obj(11); o.tubo([(0, 0, -.10), (0, 0, .12)], .020, 'madeira2', 6); o.tubo([(0, 0, .12), (.03, 0, .24), (.13, 0, .36), (.27, 0, .38), (.38, 0, .29), (.42, 0, .17)], .016, 'metal', 4, .005); o.objeto('Foice', g)
g = grupo('Cajado'); o = Obj(12); o.tubo([(0, 0, 0), (.01, 0, .7), (-.01, 0, 1.4), (0, 0, 1.62), (.05, 0, 1.74), (.13, 0, 1.76), (.18, 0, 1.69)], .022, 'madeira2', 6, .017); o.objeto('Cajado', g)
g = grupo('Talhas'); o = Obj(14); o.em(-.42, 0, 0, .3, e=1.12); talha(o); o.em(.40, .05, 0, 1.5, e=.95); talha(o, 'barro2'); o.objeto('Talhas do estábulo', g)
g = grupo('Lanche'); o = Obj(13); o.em(0, 0, 0, e=.8); hidria(o); o.em(.45, .1, 0); cesto(o, .20, .20, 12, False, 3); o.em(.3, -.35, 0, e=.7); pote(o, 'barro2'); o.objeto('Lanche dos ceifadores', g)
bpy.context.view_layer.update(); vestir(c); exportar(c, 'campo.glb')
print('INFO', {g.name: sum(len(p.vertices)-2 for o in g.all_objects for p in o.data.polygons) for g in col.children})
