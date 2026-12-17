# Gera modelos/agora/estatuas-hefesteion.glb: as estátuas de culto em bronze, Hefesto (barba, tronco nu, himácion, martelo) e
# Atena (peplo, elmo com penacho, lança e escudo).
# Adaptação das figuras de estatuas-agora.py (mesmas ferramentas de modelagem). Uso:
#   blender --background --python docs/modelagem/estatuas-hefesteion.py -- <saida.glb> [preview.png]
import os, sys

aqui = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(aqui, 'estatuas-agora.py'), encoding='utf-8').read()
exec(fonte[:fonte.index('objs = [heroi(')])          # ferramentas (Peca, manto, material...) sem exportar nada


def hefesto():
    P = Peca()
    P.bola((-0.12, -0.055, 0.04), (0.066, 0.135, 0.044))
    P.bola((0.13, -0.085, 0.04), (0.066, 0.135, 0.044))
    for x in (-0.12, 0.13):
        P.tubo([(x, 0.0, 0.05), (x * 0.95, 0.01, 0.22)], [0.058, 0.066])
    # himácion dos quadris aos tornozelos
    manto(P, [(0.16, 0.0, 0.0, 0.225, 0.155, .13), (0.34, 0.0, 0.0, 0.212, 0.146, .12), (0.55, 0.008, 0.0, 0.200, 0.140, .09),
              (0.78, 0.022, 0.0, 0.205, 0.144, .08), (0.98, 0.028, 0.0, 0.212, 0.150, .06), (1.09, 0.022, 0.0, 0.182, 0.130, .04)],
          pregas=13, fase=0.9, quebra=1.6, joelho=-0.09)
    # tronco nu, largo, de ferreiro (sem pregas)
    manto(P, [(1.05, 0.022, 0.0, 0.172, 0.122, 0), (1.18, 0.012, 0.0, 0.164, 0.116, 0), (1.34, 0.0, -0.006, 0.205, 0.138, 0),
              (1.47, 0.0, -0.004, 0.250, 0.138, 0), (1.56, 0.0, 0.0, 0.232, 0.108, 0), (1.62, 0.0, 0.0, 0.095, 0.082, 0)])
    for x in (-0.085, 0.085):                              # peitorais
        P.bola((x, -0.108, 1.43), (0.092, 0.048, 0.070), sub=3)
    # pano do ombro esquerdo até o quadril direito, e o rolo na cintura
    P.tubo([(0.20, -0.01, 1.60), (0.17, -0.13, 1.46), (0.05, -0.15, 1.28), (-0.10, -0.14, 1.15), (-0.20, -0.05, 1.08)], [0.048, 0.056, 0.060, 0.056, 0.046])
    P.tubo([(0.20, 0.01, 1.60), (0.11, 0.13, 1.42), (-0.07, 0.14, 1.21), (-0.20, 0.03, 1.08)], [0.048, 0.062, 0.058, 0.046])
    P.tubo([(-0.20, -0.04, 1.07), (-0.09, -0.135, 1.05), (0.07, -0.14, 1.07), (0.20, -0.06, 1.10)], [0.040, 0.046, 0.046, 0.036])
    manto(P, [(0.62, 0.285, -0.02, 0.020, 0.055, .15), (0.92, 0.280, -0.02, 0.038, 0.072, .15), (1.18, 0.262, -0.01, 0.052, 0.078, .12),
              (1.30, 0.245, 0.0, 0.045, 0.060, .05)], lados=20, pregas=6)

    def braco(ombro, cotovelo, mao):
        P.tubo([ombro, cotovelo, mao], [0.078, 0.054, 0.034])
        P.bola(mao, (0.044, 0.044, 0.058))
        P.bola(ombro, (0.088, 0.088, 0.088), sub=2)

    braco((-0.245, 0.0, 1.51), (-0.365, -0.02, 1.24), (-0.375, -0.17, 1.06))   # mão sobre o cabo do martelo
    braco((0.245, 0.0, 1.51), (0.305, 0.02, 1.24), (0.262, -0.09, 1.08))
    # martelo de ferreiro, a cabeça apoiada num cepo
    P.tubo([(-0.375, -0.185, 1.10), (-0.41, -0.22, 0.12)], [0.024, 0.026])
    P.tubo([(-0.585, -0.22, 0.095), (-0.245, -0.22, 0.095)], [0.095, 0.095], lados=6)
    P.tubo([(-0.245, -0.22, 0.095), (-0.19, -0.22, 0.095)], [0.095, 0.045], lados=6)

    # cabeça, barba cheia e cabelo com fita
    P.tubo([(0, 0.0, 1.57), (0, -0.01, 1.71)], [0.076, 0.062])
    P.bola((0, -0.015, 1.785), (0.094, 0.106, 0.120), sub=3)
    P.tubo([(0, -0.112, 1.810), (0, -0.138, 1.766)], [0.014, 0.022], lados=6)
    P.tubo([(-0.055, -0.106, 1.822), (0, -0.116, 1.816), (0.055, -0.106, 1.822)], [0.012, 0.017, 0.012], lados=6)
    for x in (-0.096, 0.096):
        P.bola((x, -0.005, 1.785), (0.014, 0.022, 0.032), sub=1)
    P.bola((0, 0.012, 1.828), (0.112, 0.120, 0.104), sub=3, ruido=0.09)
    P.bola((0, 0.068, 1.752), (0.096, 0.070, 0.095), sub=3, ruido=0.10)
    P.bola((0, -0.078, 1.690), (0.082, 0.064, 0.096), sub=3, ruido=0.12)
    P.tubo([(-0.058, -0.103, 1.742), (0, -0.126, 1.748), (0.058, -0.103, 1.742)], [0.014, 0.021, 0.014], lados=6)
    aro = [(0.114 * math.cos(t), 0.008 + 0.123 * math.sin(t), 1.842) for t in (2 * math.pi * k / 20 for k in range(21))]
    P.tubo(aro, [0.011] * 21, lados=5)
    return P.objeto('hefesto', [BRONZE])


def atena():
    P = Peca()
    for x in (-0.09, 0.09):
        P.bola((x, -0.07, 0.035), (0.048, 0.11, 0.036))
    # peplo longo, do peito aos pés, com pregas fundas; a dobra de cima (apoptigma) cai até a cintura
    manto(P, [(0.05, 0.0, 0.0, 0.245, 0.170, .16), (0.30, 0.0, 0.0, 0.215, 0.150, .15), (0.62, 0.0, 0.0, 0.185, 0.130, .12),
              (0.95, 0.0, 0.0, 0.170, 0.120, .09), (1.10, 0.0, 0.0, 0.140, 0.100, .04)], pregas=15, fase=0.4, joelho=0.09)
    manto(P, [(1.00, 0.0, 0.0, 0.200, 0.142, .10), (1.12, 0.0, 0.0, 0.150, 0.108, .04), (1.30, 0.0, -0.004, 0.168, 0.118, .02),
              (1.46, 0.0, 0.0, 0.195, 0.105, 0), (1.54, 0.0, 0.0, 0.175, 0.088, 0), (1.595, 0.0, 0.0, 0.070, 0.064, 0)], pregas=11)
    for x in (-0.062, 0.062):
        P.bola((x, -0.095, 1.37), (0.055, 0.042, 0.052), sub=2)
    # égide: gola de escamas com a cabeça da Górgona no meio
    for k in range(13):
        t = math.pi * (0.08 + 0.84 * k / 12)
        P.bola((math.cos(t) * 0.165, -0.035 - math.sin(t) * 0.085, 1.555 - math.sin(t) * 0.085), (0.030, 0.022, 0.030), sub=1)
    P.bola((0, -0.130, 1.455), (0.040, 0.022, 0.040), sub=2)

    def braco(ombro, cotovelo, mao):
        P.tubo([ombro, cotovelo, mao], [0.052, 0.036, 0.024])
        P.bola(mao, (0.030, 0.030, 0.044))
        P.bola(ombro, (0.056, 0.056, 0.056), sub=2)

    braco((0.185, 0.0, 1.50), (0.31, -0.03, 1.28), (0.335, -0.15, 1.40))        # mão na lança
    braco((-0.185, 0.0, 1.50), (-0.28, 0.02, 1.22), (-0.33, -0.05, 0.99))       # mão na borda do escudo
    P.tubo([(0.335, -0.165, 0.0), (0.335, -0.165, 2.22)], [0.015, 0.014])
    P.tubo([(0.335, -0.165, 2.22), (0.335, -0.165, 2.30), (0.335, -0.165, 2.42)], [0.014, 0.042, 0.003], lados=6)
    # escudo redondo apoiado no chão, com aro e bossa
    def disco(y, r, z=0.50, x=-0.40):
        return [Vector((x + math.cos(t) * r, y, z + math.sin(t) * r)) for t in (2 * math.pi * k / 26 for k in range(26))]
    P.aneis([disco(0.01, 0.44), disco(-0.05, 0.47), disco(-0.075, 0.44), disco(-0.085, 0.30), disco(-0.11, 0.10), disco(-0.115, 0.02)])
    # cabeça, cabelo caindo nas costas e elmo com penacho alto
    P.tubo([(0, 0.0, 1.55), (0, -0.008, 1.68)], [0.048, 0.042])
    P.bola((0, -0.012, 1.745), (0.078, 0.090, 0.108), sub=3)
    P.tubo([(0, -0.096, 1.770), (0, -0.116, 1.732)], [0.010, 0.016], lados=6)
    P.tubo([(-0.044, -0.090, 1.782), (0, -0.097, 1.777), (0.044, -0.090, 1.782)], [0.008, 0.012, 0.008], lados=6)
    P.tubo([(-0.030, -0.090, 1.702), (0, -0.098, 1.698), (0.030, -0.090, 1.702)], [0.007, 0.010, 0.007], lados=6)
    P.bola((0, 0.050, 1.735), (0.095, 0.070, 0.105), sub=3, ruido=0.06)
    P.tubo([(0, 0.075, 1.70), (0, 0.11, 1.56), (0, 0.12, 1.42)], [0.058, 0.050, 0.022])
    P.bola((0, 0.005, 1.832), (0.096, 0.110, 0.078), sub=3)
    P.tubo([(0, -0.095, 1.865), (0, -0.045, 1.955), (0, 0.055, 1.975), (0, 0.145, 1.90), (0, 0.185, 1.75)],
           [0.014, 0.040, 0.046, 0.038, 0.012], lados=6)
    return P.objeto('atena', [BRONZE])


objs = [hefesto(), atena()]
for ob in objs:
    print('TRIS', ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons))
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False)
