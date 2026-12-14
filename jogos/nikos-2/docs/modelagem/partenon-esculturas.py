# Gera modelos/acropole/partenon-esculturas.glb: os dois frontões do Partenon, quatro métopas, dois trechos do friso,
# o acrotério e a antefixa. Figuras próprias, com as mesmas ferramentas de estatuas-agora.py. Uso:
#   blender --background --python docs/modelagem/partenon-esculturas.py -- <saida.glb> [previa.png]
# Medidas já em unidades do jogo. Frente = -Y no Blender (+Z no Three.js). Lados (X): direita de quem olha de frente.
# Temas pela tradição antiga (Pausânias 1.24.5): leste, o nascimento de Atena; oeste, a disputa de Atena e Poseidon.
# A posição de cada figura é reconstrução hipotética.
import os, sys

aqui = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(aqui, 'estatuas-agora.py'), encoding='utf-8').read()
exec(fonte[:fonte.index('objs = [heroi(')])          # ferramentas (Peca, manto, material...) sem exportar nada

MARMORE_E = material('marmore_escultura', (0.80, 0.74, 0.62), 0.0, 0.75)
TINTA_V = material('manto_vermelho', (0.36, 0.09, 0.06), 0.0, 0.8)
TINTA_A = material('manto_azul', (0.07, 0.12, 0.30), 0.0, 0.8)
TINTA_O = material('manto_ocre', (0.52, 0.32, 0.10), 0.0, 0.8)
OURO_E = material('bronze_dourado', (0.62, 0.42, 0.11), 0.55, 0.4)
VERDE_E = material('folha_oliveira', (0.12, 0.19, 0.08), 0.0, 0.85)
MATS = [MARMORE_E, TINTA_V, TINTA_A, TINTA_O, OURO_E, VERDE_E]
PELE, VERM, AZ, OCRE_, OURO_, VERDE_ = range(6)


class Grupo(Peca):
    """Peca com cor por trecho: tudo o que for criado entre duas chamadas de cor() leva o mesmo material."""
    def __init__(self):
        super().__init__()
        self.atual = PELE

    def aneis(self, aneis, tampa=True):
        antes = len(self.bm.faces)
        super().aneis(aneis, tampa)
        self.pintar(antes)

    def bola(self, c, r, sub=2, ruido=0.0, giro=None):
        antes = len(self.bm.faces)
        super().bola(c, r, sub=sub, ruido=ruido, giro=giro)
        self.pintar(antes)

    def pintar(self, antes):
        self.bm.faces.ensure_lookup_table()
        for i in range(antes, len(self.bm.faces)):
            self.bm.faces[i].material_index = self.atual

    def cor(self, i):
        self.atual = i
        return self


DE_PE = dict(pe_e=(-.07, -.01, .02), pe_d=(.07, -.01, .02), jo_e=(-.065, -.012, .27), jo_d=(.065, -.012, .27),
             qua=(0, 0, .50), pei=(0, 0, .68), pes=(0, 0, .815), cab=(0, -.01, .892),
             om_e=(-.125, 0, .775), om_d=(.125, 0, .775), co_e=(-.168, .012, .615), co_d=(.168, .012, .615),
             ma_e=(-.182, -.02, .47), ma_d=(.182, -.02, .47))
SENTADO = dict(DE_PE, pe_e=(-.08, -.25, .02), pe_d=(.08, -.27, .02), jo_e=(-.085, -.21, .31), jo_d=(.085, -.21, .31),
               qua=(0, .01, .29), pei=(0, .02, .47), pes=(0, .02, .605), cab=(0, 0, .682),
               om_e=(-.125, .02, .565), om_d=(.125, .02, .565), co_e=(-.175, 0, .41), co_d=(.175, 0, .41),
               ma_e=(-.11, -.14, .35), ma_d=(.11, -.15, .35))
DEITADO = dict(DE_PE, pe_e=(.46, -.02, .04), pe_d=(.50, .05, .05), jo_e=(.24, -.05, .17), jo_d=(.27, .06, .12),
               qua=(0, 0, .09), pei=(-.155, 0, .215), pes=(-.235, 0, .32), cab=(-.268, -.012, .392),
               om_e=(-.30, -.07, .27), om_d=(-.19, .07, .30), co_e=(-.37, -.09, .08), co_d=(-.10, .05, .17),
               ma_e=(-.27, -.12, .04), ma_d=(.02, -.04, .15))


def figura(G, x, H, base=None, yaw=0.0, z=0.0, y=0.0, veste='peplo', tinta=PELE, elmo=False, barba=False,
           lanca=False, escudo=False, sub=2, lados=28, assento=False, capa=None, **ajustes):
    """Uma figura de altura H (de pé) em (x, y, z). yaw gira em torno do eixo vertical."""
    j = dict(base or DE_PE)
    j.update(ajustes)
    rot = math.radians(yaw)
    ca, sa = math.cos(rot), math.sin(rot)

    def m(p):
        px, py, pz = p
        return Vector((x + H * (px * ca - py * sa), y + H * (px * sa + py * ca), z + H * pz))

    def t(pontos, raios, n=8):
        G.tubo([m(p) for p in pontos], [r * H for r in raios], lados=n)

    def b(p, r, s=1, ruido=0.0):
        G.bola(m(p), (r[0] * H, r[1] * H, r[2] * H), sub=s, ruido=ruido)

    deitado = j['qua'][2] < .2
    dobrado = j['qua'][2] < .4
    G.cor(PELE)
    for lado in ('e', 'd'):
        b((j['pe_' + lado][0], j['pe_' + lado][1] - .025, j['pe_' + lado][2]), (.028, .055, .02))
        sx = -.052 if lado == 'e' else .052
        t([(j['qua'][0] + sx, j['qua'][1], j['qua'][2]), j['jo_' + lado], j['pe_' + lado]], [.066, .045, .028])
    meio = lambda a, c, f: tuple(a[i] + (c[i] - a[i]) * f for i in range(3))
    G.cor(PELE if veste in ('nu', 'himation') else tinta)
    t([j['qua'], meio(j['qua'], j['pei'], .5), j['pei'], meio(j['pei'], j['pes'], .72), j['pes']],
      [.098, .083, .108, .09, .037], 10)
    if veste == 'peplo' and not dobrado:
        G.cor(tinta)
        q = j['qua']
        xp, yp = (j['pe_e'][0] + j['pe_d'][0]) / 2, (j['pe_e'][1] + j['pe_d'][1]) / 2
        larg = abs(j['pe_d'][0] - j['pe_e'][0]) / 2
        perfil = []
        for f, rx, ry, dobra in ((.02, larg + .055, .092, .2), (.2, larg * .6 + .064, .082, .18), (.4, .11, .086, .13),
                                 (.52, .102, .082, .05)):
            k = (f - .02) / .5
            c = m((xp + (q[0] - xp) * k, yp + (q[1] - yp) * k, f))
            perfil.append((c.z, c.x, c.y, rx * H, ry * H, dobra))
        manto(G, perfil, lados=lados, pregas=11, fase=x * 3, quebra=.6, joelho=None)
        manto_b = []
        for f, rx, ry, dobra in ((.45, .128, .1, .16), (.55, .102, .082, .05), (.62, .106, .084, .02)):
            c = m((q[0], q[1], f))
            manto_b.append((c.z, c.x, c.y, rx * H, ry * H, dobra))
        manto(G, manto_b, lados=lados, pregas=9, fase=x)
    elif veste in ('peplo', 'himation') and dobrado:
        G.cor(tinta)
        for lado in ('e', 'd'):
            sx = -.05 if lado == 'e' else .05
            q = (j['qua'][0] + sx, j['qua'][1], j['qua'][2])
            t([q, meio(q, j['jo_' + lado], .5), j['jo_' + lado], meio(j['jo_' + lado], j['pe_' + lado], .9)], [.1, .08, .062, .052], 9)
        for f in (.2, .45, .7):                               # pregas atravessando o colo e caindo até o chão
            a = meio(j['qua'], j['jo_e'], f)
            c = meio(j['qua'], j['jo_d'], f)
            t([(a[0] - .07, a[1] - .02, a[2] + .02), (0, meio(a, c, .5)[1] - .05, min(a[2], c[2]) - .04),
               (c[0] + .07, c[1] - .02, c[2] + .02)], [.008, .022, .008], 5)
        for sx in (-.07, 0, .07):
            k = meio(j['jo_e'], j['jo_d'], .5)
            t([(k[0] + sx, k[1], k[2]), (k[0] + sx * 1.3, k[1] - .03, max(.03, k[2] * .5)), (k[0] + sx * 1.7, k[1] - .02, .02)],
              [.028, .022, .012], 6)
    elif veste == 'himation':
        G.cor(tinta)
        q = j['qua']
        perfil = []
        for f, rx, ry, dobra in ((.16, .12, .095, .16), (.34, .114, .088, .12), (.5, .11, .085, .07), (.56, .094, .074, .03)):
            c = m((q[0], q[1], f))
            perfil.append((c.z, c.x, c.y, rx * H, ry * H, dobra))
        manto(G, perfil, lados=lados, pregas=10, fase=x * 2, quebra=1.4)
        t([(j['om_e'][0] + .02, j['om_e'][1] - .02, j['om_e'][2] + .02), (0, -.09, .66), (.07, -.075, .53)], [.028, .036, .03], 7)
        t([(j['om_e'][0], j['om_e'][1] + .04, j['om_e'][2]), (-.12, .09, .55), (-.12, .08, .30)], [.028, .045, .016], 7)
    if capa is not None:
        G.cor(capa)
        oe, od = j['om_e'], j['om_d']
        for k in range(5):
            f = k / 4
            topo = (oe[0] + (od[0] - oe[0]) * f, oe[1] + (od[1] - oe[1]) * f + .06, oe[2] + .01)
            baixo = (topo[0] * 1.5 + (.05 if k % 2 else -.02), .12 + (.02 if k % 2 else 0), j['qua'][2] * .34)
            t([topo, ((topo[0] + baixo[0]) / 2, .13, (topo[2] + baixo[2]) / 2), baixo], [.03, .042 if k % 2 else .03, .014], 6)
    G.cor(PELE)
    for lado in ('e', 'd'):
        om, co, ma = j['om_' + lado], j['co_' + lado], j['ma_' + lado]
        G.cor(PELE)
        t([om, co, ma], [.042, .031, .02])
        b(ma, (.023, .023, .032))
        G.cor(tinta if veste == 'peplo' else PELE)
        b(om, (.047, .047, .047))
    G.cor(PELE)
    c = j['cab']
    t([j['pes'], (c[0], c[1] + .006, c[2] - .035)], [.036, .032])
    b(c, (.052, .058, .068), sub)
    t([(c[0], c[1] - .05, c[2] + .012), (c[0], c[1] - .067, c[2] - .012)], [.007, .011], 5)
    b((c[0], c[1] + .014, c[2] + .022), (.063, .068, .055), 1, ruido=.09)
    if veste == 'peplo' and not elmo:
        b((c[0], c[1] + .048, c[2] - .02), (.036, .033, .04), 1, ruido=.08)
    if barba:
        b((c[0], c[1] - .038, c[2] - .048), (.036, .03, .046), 1, ruido=.12)
    if elmo:
        G.cor(OURO_)
        b((c[0], c[1] + .006, c[2] + .03), (.056, .065, .046), 1)
        t([(c[0], c[1] - .055, c[2] + .05), (c[0], c[1], c[2] + .112), (c[0], c[1] + .07, c[2] + .085), (c[0], c[1] + .09, c[2] + .01)],
          [.008, .022, .022, .007], 6)
    if lanca:
        ma = j['ma_d']
        G.cor(OURO_)
        t([(ma[0], ma[1] - .012, .0), (ma[0], ma[1] - .012, .965)], [.008, .007], 5)
    if escudo:
        ma = j['ma_e']
        G.cor(OURO_)
        cz_, cx_ = max(.19, ma[2] - .05), ma[0] - .02
        G.aneis([[m((cx_ + math.cos(a) * r, ma[1] + yy, cz_ + math.sin(a) * r)) for a in (2 * math.pi * k / 16 for k in range(16))]
                 for yy, r in ((.01, .155), (-.02, .165), (-.035, .14), (-.052, .05), (-.055, .008))])
    if assento:
        G.cor(PELE)
        for dz0, dz1, lx in ((0.0, .03, .17), (.22, .27, .15)):
            G.aneis([[m(p) for p in ((-lx, -.05, zz), (lx, -.05, zz), (lx, .12, zz), (-lx, .12, zz))] for zz in (dz0, dz1)])
        for px in (-.14, .14):
            t([(px, -.03, .02), (px, -.03, .23)], [.018, .018], 6)
            t([(px, .10, .02), (px, .10, .52)], [.02, .016], 6)
    G.cor(PELE)


def cavalo(G, x, H, dirx=1, empina=0.0, y=0.0, z=0.0, cavaleiro=False, sub=2):
    """Cavalo de altura H, de perfil, olhando para +X (dirx=1) ou -X. empina: graus em torno das ancas."""
    a = math.radians(empina)
    ox, oz = -.3, .5

    def m(p, gira=True):
        px, py, pz = p
        if gira:
            rx = ox + (px - ox) * math.cos(a) - (pz - oz) * math.sin(a)
            pz = oz + (px - ox) * math.sin(a) + (pz - oz) * math.cos(a)
            px = rx
        return Vector((x + H * px * dirx, y + H * py, z + H * pz))

    def t(pontos, raios, n=8, gira=True):
        G.tubo([m(p, gira) for p in pontos], [r * H for r in raios], lados=n)

    G.cor(PELE)
    t([(-.40, 0, .56), (-.28, 0, .57), (-.02, 0, .535), (.20, 0, .57), (.28, 0, .60)], [.085, .145, .13, .15, .08], 10)
    t([(.20, 0, .63), (.33, 0, .80), (.42, 0, .93)], [.105, .072, .055], 9)
    t([(.40, 0, .945), (.50, 0, .91), (.60, 0, .80), (.63, 0, .775)], [.06, .056, .036, .026], 8)
    for py in (-.03, .03):
        t([(.415, py, .975), (.405, py * 1.4, 1.04)], [.018, .004], 5)
    t([(.18, 0, .72), (.29, 0, .88), (.40, 0, 1.0)], [.022, .034, .016], 6)         # crina
    for py, dx in ((-.085, .0), (.085, .09)):
        t([(-.30, py, .52), (-.37 + dx, py, .30), (-.29 + dx, py, .16), (-.28 + dx, py, .02)], [.062, .03, .022, .024], 7, gira=False)
        if empina:
            t([(.21, py, .52), (.40 + dx * .4, py, .48), (.37 + dx, py, .30), (.40 + dx, py, .24)], [.052, .028, .02, .022], 7)
        else:
            t([(.21, py, .52), (.23 + dx, py, .30), (.22 + dx, py, .14), (.25 + dx, py, .02)], [.052, .028, .02, .024], 7)
    t([(-.40, 0, .62), (-.52, 0, .55), (-.56, 0, .30)], [.035, .05, .012], 7)       # cauda
    if cavaleiro:
        figura(G, x - .03 * H * dirx, H * .9, base=SENTADO, y=y, z=z + H * .40, yaw=70 * dirx, veste='himation', sub=1, lados=14,
               jo_e=(-.13, -.13, .24), jo_d=(.13, -.13, .24), pe_e=(-.15, -.08, .02), pe_d=(.15, -.08, .02))


def cabeca_de_cavalo(G, x, H, dirx=1):
    def m(p):
        return Vector((x + H * p[0] * dirx, H * p[1], H * p[2]))

    def t(pontos, raios, n=8):
        G.tubo([m(p) for p in pontos], [r * H for r in raios], lados=n)

    G.cor(PELE)
    t([(-.30, 0, .0), (-.12, 0, .34), (.10, 0, .62)], [.26, .20, .14], 9)
    t([(.06, 0, .66), (.30, 0, .62), (.55, 0, .42), (.62, 0, .38)], [.15, .13, .085, .06], 8)
    for py in (-.07, .07):
        t([(.10, py, .76), (.06, py * 1.4, .95)], [.04, .008], 5)
    t([(-.30, 0, .18), (-.10, 0, .60), (.08, 0, .82)], [.05, .08, .035], 6)


def oliveira(G, x, H):
    G.cor(PELE)
    G.tubo([(x, .02, 0), (x - .05, .02, H * .38), (x + .04, .02, H * .66)], [.11, .085, .05], lados=7)
    for dx, dz in ((-.28, .74), (.30, .80), (0, .92)):
        G.tubo([(x, .02, H * .52), (x + dx * .6, .02, H * (dz - .1))], [.045, .025], lados=6)
    G.cor(VERDE_)
    for dx, dz, r in ((-.33, .76, .24), (.33, .82, .23), (0, .93, .27), (-.14, .84, .2), (.14, .72, .19)):
        G.bola((x + dx, .0, H * dz), (r, .13, r * .62), sub=2, ruido=.22)
    G.cor(PELE)


def asas(G, x, H, z=0.0):
    G.cor(PELE)
    for s in (-1, 1):
        for k, (dx, dz, r) in enumerate(((.30, .97, .045), (.36, .86, .04), (.34, .74, .032))):
            G.tubo([(x + s * .07 * H, .09 * H, z + .72 * H), (x + s * .19 * H, .11 * H, z + (.80 + .06 - k * .06) * H),
                    (x + s * dx * H, .10 * H, z + dz * H)], [r * H * .7, r * H, r * H * .2], lados=6)


def frontao_leste():
    G = Grupo()
    # centro: Zeus no trono, Atena nascida já armada, Hefesto com o machado
    figura(G, -.62, 2.55, base=SENTADO, yaw=38, veste='himation', tinta=OCRE_, barba=True, assento=True,
           ma_d=(.20, -.10, .46), co_d=(.19, -.02, .43))
    figura(G, .58, 2.2, yaw=-22, veste='peplo', tinta=AZ, elmo=True, lanca=True, escudo=True,
           co_d=(.21, -.04, .66), ma_d=(.235, -.08, .70), ma_e=(-.22, -.05, .46))
    figura(G, 1.72, 2.0, yaw=-30, veste='himation', tinta=VERM, barba=True,
           pe_d=(.17, -.01, .02), jo_d=(.13, -.05, .27), qua=(.03, 0, .49), pei=(.06, 0, .67), pes=(.075, 0, .81), cab=(.06, -.02, .888),
           om_e=(-.06, 0, .765), om_d=(.19, 0, .775), co_e=(-.13, -.06, .84), ma_e=(-.06, -.09, .93), co_d=(.24, -.04, .66), ma_d=(.16, -.09, .76))
    G.cor(OURO_)
    G.tubo([(1.55, -.2, 1.83), (2.05, -.2, 1.55)], [.022, .022], lados=5)
    G.bola((1.54, -.2, 1.84), (.11, .045, .085), sub=1)
    figura(G, -1.78, 2.0, yaw=28, veste='peplo', tinta=VERM, co_e=(-.20, -.05, .66), ma_e=(-.24, -.11, .75))
    figura(G, 2.85, 1.72, yaw=-50, veste='peplo', tinta=PELE, co_e=(-.24, 0, .82), ma_e=(-.34, -.02, .88), co_d=(.24, 0, .66), ma_d=(.34, -.02, .72))
    asas(G, 2.85, 1.72)
    figura(G, -2.85, 1.78, yaw=40, veste='peplo', tinta=PELE, co_d=(.19, -.06, .64), ma_d=(.14, -.13, .68))
    # as deusas sentadas e os deuses reclinados acompanham a descida do telhado
    figura(G, -3.95, 1.85, base=SENTADO, yaw=52, veste='peplo', tinta=AZ, assento=True)
    figura(G, 3.95, 1.85, base=SENTADO, yaw=-52, veste='peplo', tinta=OCRE_, assento=True)
    figura(G, 4.9, 1.45, base=SENTADO, yaw=-18, veste='peplo', tinta=PELE, ma_e=(-.19, -.06, .40), assento=True)
    figura(G, -5.25, 1.75, base=DEITADO, veste='nu')                                             # Dioniso
    figura(G, 5.95, 1.55, base=DEITADO, yaw=180, veste='peplo', tinta=PELE)                      # reclinada no colo da outra
    # carros do Sol (nasce) e da Lua (se põe) nos cantos
    cabeca_de_cavalo(G, -6.85, .62, 1)
    cabeca_de_cavalo(G, -7.55, .42, 1)
    cabeca_de_cavalo(G, 6.95, .58, -1)
    cabeca_de_cavalo(G, 7.6, .4, -1)
    return G.objeto('frontao_leste', MATS, suave=True)


def frontao_oeste():
    G = Grupo()
    oliveira(G, 0, 2.3)
    # Atena (à esquerda de quem olha) e Poseidon recuam um do outro, a oliveira entre eles
    figura(G, -1.05, 2.25, yaw=14, veste='peplo', tinta=AZ, elmo=True,
           pe_e=(-.17, -.01, .02), pe_d=(.10, -.03, .02), jo_e=(-.13, -.02, .26), jo_d=(.09, -.06, .27),
           qua=(-.05, 0, .49), pei=(-.085, 0, .665), pes=(-.105, 0, .80), cab=(-.10, -.02, .878),
           om_e=(-.23, 0, .755), om_d=(.02, 0, .775), co_e=(-.30, -.03, .62), ma_e=(-.33, -.08, .50), co_d=(.13, -.05, .83), ma_d=(.19, -.09, .93))
    G.cor(OURO_)
    G.tubo([(-.98, -.22, 2.12), (-2.05, -.22, .85)], [.022, .018], lados=5)
    figura(G, 1.05, 2.25, yaw=-14, veste='nu', barba=True, capa=VERM,
           pe_d=(.17, -.01, .02), pe_e=(-.10, -.03, .02), jo_d=(.13, -.02, .26), jo_e=(-.09, -.06, .27),
           qua=(.05, 0, .49), pei=(.085, 0, .665), pes=(.105, 0, .80), cab=(.10, -.02, .878),
           om_e=(-.02, 0, .775), om_d=(.23, 0, .755), co_d=(.30, -.03, .62), ma_d=(.30, -.10, .52), co_e=(-.13, -.05, .82), ma_e=(-.17, -.09, .92))
    G.cor(OURO_)
    G.tubo([(.98, -.25, 2.14), (1.95, -.25, .55)], [.022, .02], lados=5)
    for dx in (-.11, 0, .11):
        G.tubo([(.98, -.25, 2.14), (.93 + dx * .5, -.25, 2.21), (.89 + dx, -.25, 2.37)], [.016, .016, .006], lados=5)
    # parelhas empinadas e quem conduz
    cavalo(G, -2.65, 1.5, dirx=-1, empina=30, y=-.12)
    cavalo(G, -3.05, 1.36, dirx=-1, empina=38, y=.14)
    cavalo(G, 2.65, 1.5, dirx=1, empina=30, y=-.12)
    cavalo(G, 3.05, 1.36, dirx=1, empina=38, y=.14)
    figura(G, -4.1, 1.6, yaw=30, veste='peplo', tinta=VERM, co_e=(.02, -.11, .67), ma_e=(.16, -.16, .66), co_d=(.22, -.07, .68), ma_d=(.29, -.13, .66))
    figura(G, 4.1, 1.6, yaw=-30, veste='peplo', tinta=OCRE_, co_d=(-.02, -.11, .67), ma_d=(-.16, -.16, .66), co_e=(-.22, -.07, .68), ma_e=(-.29, -.13, .66))
    figura(G, -5.05, 1.4, base=SENTADO, yaw=55, veste='himation', tinta=PELE, barba=True)
    figura(G, 5.05, 1.4, base=SENTADO, yaw=-55, veste='peplo', tinta=AZ)
    figura(G, -5.95, 1.05, base=SENTADO, yaw=30, veste='peplo', tinta=PELE)
    figura(G, 5.95, 1.05, base=SENTADO, yaw=-30, veste='nu')
    # rios deitados nos cantos, com os pés apontados para a ponta
    figura(G, -6.75, 1.25, base=DEITADO, yaw=180, veste='nu')
    figura(G, 6.75, 1.25, base=DEITADO, veste='himation', tinta=PELE)
    return G.objeto('frontao_oeste', MATS, suave=True)


# ---------- métopas: cena num quadrado de 1 × 1, chão em z = 0, relevo raso ----------
def luta(G, x, H, yaw, gira=1, **kw):
    """Figura em luta: perna afastada, tronco inclinado para o adversário (gira = +1 para a direita)."""
    k = gira
    figura(G, x, H, yaw=yaw, sub=1, lados=12,
           pe_e=(-.17, -.01, .02), pe_d=(.15, -.03, .02), jo_e=(-.12, -.02, .26), jo_d=(.14, -.06, .25),
           qua=(.0, 0, .47), pei=(.045 * k, 0, .645), pes=(.07 * k, 0, .775), cab=(.085 * k, -.02, .852),
           om_e=(-.06 + .06 * k, 0, .73), om_d=(.19 * 1 + .02 * k, 0, .73), co_e=(-.22, -.02, .72), ma_e=(-.27 + .05 * k, -.05, .84),
           co_d=(.25, -.03, .70), ma_d=(.31, -.07, .74), **kw)


def metopa_centauro():
    G = Grupo()
    cavalo(G, -.19, .56, dirx=1, empina=34, sub=1)
    figura(G, -.03, .55, base=SENTADO, z=.31, yaw=62, veste='nu', barba=True, sub=1, lados=12,
           jo_e=(-.04, -.02, .24), jo_d=(.04, -.02, .24), pe_e=(-.04, 0, .2), pe_d=(.04, 0, .2),
           co_d=(.20, -.08, .62), ma_d=(.20, -.2, .68), co_e=(-.18, -.04, .66), ma_e=(-.14, -.06, .84))
    luta(G, .27, .86, -38, gira=-1, veste='nu', capa=VERM)
    return G.objeto('metopa_a', MATS)


def metopa_amazona():
    G = Grupo()
    luta(G, -.21, .86, 32, gira=1, veste='nu', capa=AZ, escudo=True, elmo=True)
    luta(G, .22, .80, -32, gira=-1, veste='himation', tinta=VERM)
    return G.objeto('metopa_b', MATS)


def metopa_gigante():
    G = Grupo()
    luta(G, -.14, .90, 34, gira=1, veste='peplo', tinta=PELE, elmo=True, lanca=True)
    figura(G, .23, .80, base=SENTADO, yaw=-55, veste='nu', barba=True, sub=1, lados=12,
           co_e=(-.20, -.08, .62), ma_e=(-.14, -.14, .78), co_d=(.22, 0, .42), ma_d=(.24, -.06, .20))
    return G.objeto('metopa_c', MATS)


def metopa_queda():
    G = Grupo()
    luta(G, .10, .90, -30, gira=-1, veste='nu', capa=VERM, escudo=True, elmo=True)
    figura(G, -.16, .66, base=DEITADO, yaw=10, y=-.1, veste='nu', sub=1, lados=12)
    return G.objeto('metopa_d', MATS)


# ---------- friso das Panateneias: trechos de 3 × 1 ----------
def friso_cavalaria():
    G = Grupo()
    for i, x in enumerate((-1.05, 0.0, 1.05)):
        cavalo(G, x, .74, dirx=1, empina=14 + 8 * (i % 2), cavaleiro=True, sub=1)
    return G.objeto('friso_a', MATS)


def friso_procissao():
    G = Grupo()
    for i, x in enumerate((-1.2, -.6, 0.0, .6, 1.2)):
        kw = dict(co_d=(.12, -.1, .62), ma_d=(.1, -.16, .74)) if i % 2 == 0 else {}
        figura(G, x, .92, yaw=62, veste='peplo' if i % 3 else 'himation', tinta=PELE, sub=1, lados=12, **kw)
        if i % 2 == 0:                                        # vaso levado nas mãos
            G.cor(PELE)
            G.bola((x + .12, -.05, .73), (.055, .055, .085), sub=1)
    return G.objeto('friso_b', MATS)


# ---------- palmetas: altura 1, base em z = 0 ----------
def palmeta(nome, folhas, lados):
    G = Grupo()
    G.cor(PELE)
    G.aneis([[Vector((sx * w, sy * .09, zz)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for w, zz in ((.3, 0), (.36, .12), (.26, .18))])
    G.cor(OURO_)
    for s in (-1, 1):
        G.tubo([(s * .08, 0, .2), (s * .28, 0, .24), (s * .34, 0, .38), (s * .24, 0, .42), (s * .19, 0, .34)],
               [.045, .05, .045, .035, .02], lados=lados)
    for i in range(folhas):
        a = math.radians(-62 + 124 * i / (folhas - 1))
        comp = .78 - abs(a) * .2
        p0 = Vector((math.sin(a) * .06, 0, .24))
        p2 = p0 + Vector((math.sin(a) * comp, 0, math.cos(a) * comp))
        p1 = p0.lerp(p2, .6) + Vector((math.sin(a) * .03, -.01, 0))
        G.tubo([p0, p1, p2], [.03, .06, .008], lados=lados)
    return G.objeto(nome, MATS, suave=False)


objs = [frontao_leste(), frontao_oeste(), metopa_centauro(), metopa_amazona(), metopa_gigante(), metopa_queda(),
        friso_cavalaria(), friso_procissao(), palmeta('acroterio', 7, 6), palmeta('antefixa', 5, 4)]
total = 0
for ob in objs:
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    total += tris
    z = [v.co.z for v in ob.data.vertices]
    x = [v.co.x for v in ob.data.vertices]
    print('TRIS', ob.name, tris, 'x %.2f %.2f z %.2f %.2f' % (min(x), max(x), min(z), max(z)))
print('TOTAL', total)
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False)

if PREVIEW:
    cena = bpy.context.scene
    pos = [(0, 0, 6.4), (0, 0, 3.4)] + [(-6.5 + i * 1.3, 0, 1.6) for i in range(4)] + [(.6, 0, 1.6), (4.2, 0, 1.6), (6.8, 0, 1.6), (7.9, 0, 1.6)]
    for ob, p in zip(objs, pos):
        ob.location = p
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 17.6
    co = bpy.data.objects.new('c', cam); cena.collection.objects.link(co)
    co.location = (0, -20, 5.2); co.rotation_euler = (math.radians(88), 0, 0)
    cena.camera = co
    cena.render.engine = 'BLENDER_WORKBENCH'
    cena.display.shading.light = 'STUDIO'
    cena.display.shading.color_type = 'MATERIAL'
    cena.display.shading.show_cavity = True
    cena.display.shading.cavity_type = 'BOTH'
    cena.render.resolution_x = 1600; cena.render.resolution_y = 900
    cena.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
