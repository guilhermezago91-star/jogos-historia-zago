"""Kit residencial editável. Blender 4.5, +Z vertical, frente local em -Y.

Revisão Opus (06/12/2026) sobre a revisão do Codex das 10h03. Mudanças marcadas com
"Opus": telhados gregos baixos com capas (kalypteres), tons de telha e reboco por variante,
faixas pintadas só na casa abastada, capeamento de barro nas populares, dois sobrados
modestos (H02_C e H06_C), toldo de madeira em lojas/oficinas, forno, altar, poço e madeira
empilhada. Lotes, alas, portas e pivôs do Codex preservados.
"""
import math
from random import Random

import bpy
import bmesh
from mathutils import Vector

from tipologias import ACESSO, ALTURAS, NOMES, PORTA


CORES = {
    'Ocre vermelho':'A25B48','Azul mineral':'536E72','Ocre queimado':'AC7856',
    'Adobe cru':'BA8560', 'Adobe claro':'C99A71', 'Terra compactada':'AE8A65',
    'Reboco claro':'E4D5B7', 'Reboco bege':'D9BD91', 'Cal de acabamento':'EEE1C7',
    'Pedra calcária':'AC9F87', 'Calcário claro':'C0B196', 'Calcário escuro':'8E826C',
    'Madeira natural':'946644', 'Madeira escurecida':'5D4131', 'Cerâmica':'AD5B42',
    'Telha rubra':'AB5742', 'Telha ocre':'B9744E', 'Telha escura':'8E4A38',
    'Telha clara':'C7836A', 'Piso de terra':'B39270', 'Piso de pedra':'BEB099',
    # Opus: dois rebocos a mais para variar fachadas sem sair da paleta de terra.
    'Reboco ocre':'D2A877', 'Telha sombra':'763C2E', 'Reboco rosado':'D8B39B', 'Capa de barro':'9E7A58',
    'Linho':'D9C6A4', 'Solo cultivado':'7D6248', 'Folhas':'79834D',
    'Sombra de aberturas':'332822', 'Terreno':'C8B493', 'Vias da planta':'B59D7D',
    'Limite do quarteirão':'8B795B', 'Fundo de estúdio':'DDD3C0',
}
MATERIAIS = {}


def cor_linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def material(nome):
    if nome not in MATERIAIS:
        h = CORES[nome]
        rgb = tuple(cor_linear(int(h[i:i+2], 16) / 255) for i in (0,2,4))
        mat = bpy.data.materials.new(nome)
        mat.diffuse_color = (*rgb,1)
        mat.use_nodes = True
        shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        shader.inputs['Base Color'].default_value = (*rgb,1)
        shader.inputs['Roughness'].default_value = .84
        MATERIAIS[nome] = mat
    return MATERIAIS[nome]


def colecao(nome, parent):
    col = bpy.data.collections.new(nome)
    parent.children.link(col)
    return col


BOX_FACES = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]


def prisma(points, lower, upper):
    count = len(points)
    zs = lambda level: [level] * count if isinstance(level, (float,int)) else level
    verts = [(x,y,z) for level in (lower,upper) for (x,y),z in zip(points,zs(level))]
    return verts, [tuple(reversed(range(count))),tuple(range(count,2*count)),
        *((i,(i+1)%count,(i+1)%count+count,i+count) for i in range(count))]


def caixa_geo(x1,y1,z1,x2,y2,z2):
    return prisma([(x1,y1),(x2,y1),(x2,y2),(x1,y2)],z1,z2)


class Pecas:
    """Acumula detalhes de uma peça editável sem criar um objeto por pedra ou telha."""
    def __init__(self):
        self.vertices, self.faces, self.cores = [], [], []

    def adicionar(self, geom, cor):
        vertices, faces = geom
        offset = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(i+offset for i in face) for face in faces)
        self.cores.extend([cor]*len(faces))

    def caixa(self, x1,y1,z1,x2,y2,z2,cor):
        if x2 > x1 and y2 > y1 and z2 > z1:
            self.adicionar(caixa_geo(x1,y1,z1,x2,y2,z2),cor)

    def objeto(self, nome, col, transform=lambda x,y,z:(x,y,z), fechar=True):
        if not self.faces:
            return None
        mesh = bpy.data.meshes.new(nome)
        world = [Vector(transform(*v)) for v in self.vertices]
        center = Vector(tuple((min(v[i] for v in world)+max(v[i] for v in world))/2 for i in range(3)))
        mesh.from_pydata([v-center for v in world], [], self.faces)
        if fechar:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
            bm.to_mesh(mesh)
            bm.free()
        mesh.update()
        for c in dict.fromkeys(self.cores):
            mesh.materials.append(material(c))
        for face,c in zip(mesh.polygons,self.cores):
            face.material_index = mesh.materials.find(c)
        obj = bpy.data.objects.new(nome,mesh)
        col.objects.link(obj)
        obj.location = center
        return obj


def bloco(col,nome,x1,y1,z1,x2,y2,z2,cor):
    p=Pecas()
    p.caixa(x1,y1,z1,x2,y2,z2,cor)
    return p.objeto(nome,col)


def parede(col,nome,a,b,z,h,cor,rng,aberturas=(),esp=.25,soco=.30,regular=False):
    ax,ay=a
    dx,dy=b[0]-ax,b[1]-ay
    L=math.hypot(dx,dy)
    ux,uy=dx/L,dy/L
    T=lambda s,n,k:(ax+ux*s-uy*n,ay+uy*s+ux*n,z+k)
    p,base,madeira,folhas=Pecas(),Pecas(),Pecas(),Pecas()
    aberturas=sorted(aberturas)
    cur=0
    segmentos=[]
    for s,w,bottom,top,kind in aberturas:
        start,end=s-w/2,s+w/2
        if start < cur+.035 or end > L-.04 or top > h-.04:
            raise ValueError((nome,L,h,(s,w,bottom,top,kind)))
        segmentos.append((cur,start,0,h))
        segmentos.extend([(start,end,0,bottom),(start,end,top,h)])
        cur=end
        madeira.caixa(start-.075,-esp*.65,top,end+.075,esp*.65,top+.095,'Madeira escurecida')
        if kind != 'janela':
            for edge,sign in [(start,-1),(end,1)]:
                madeira.caixa(edge+min(0,sign*.085),-esp*.68,bottom,
                               edge+max(0,sign*.085),esp*.68,top,'Madeira natural')
        if kind == 'janela':
            madeira.caixa(start-.05,-esp*.65,bottom-.055,end+.05,esp*.64,bottom,'Madeira natural')
            for k in (1,2):
                x=start+w*k/3
                madeira.caixa(x-.023,-.045,bottom,x+.023,.035,top,'Madeira escurecida')
        if kind in ('porta','dupla','portao'):
            leaves=[(start,end)] if kind=='porta' else [(start,s-.014),(s+.014,end)]
            for i,(left,right) in enumerate(leaves):
                wood=Pecas()
                width=right-left
                panels=5 if len(leaves)==1 else 4
                wood.caixa(left+.009,-.032,bottom+.027,right-.009,.032,top-.018,'Madeira escurecida')
                for j in range(panels):
                    l=left+j*width/panels+.010
                    wood.caixa(l,-.047,bottom+.035,l+width/panels-.021,.023,top-.025,
                              ['Madeira escurecida','Madeira natural','Madeira escurecida'][j%3])
                for k in (bottom+.39,top-.42):
                    wood.caixa(left+.03,-.074,k,right-.035,-.043,k+.105,'Madeira natural')
                grip=(right-.17 if i==0 else left+.11)
                wood.caixa(grip-.038,-.106,1.02,grip+.058,-.055,1.125,'Madeira natural')
                if ESTILO.get('abertas'):
                    # Interiores 06/12: folha aberta para dentro (n>0), rebatida contra a face interna da parede
                    # (180°, não estreita pátio nem corredor); a 90° só quando falta parede ao lado do vão.
                    hs,sg=(left,1) if i==0 else (right,-1)
                    livre=hs if i==0 else L-hs
                    if livre>=width+.12:
                        nh=(esp/2+.042)/2
                        To=lambda s,n,k,hs=hs,nh=nh:T(2*hs-s,2*nh-n,k)
                    else:
                        To=lambda s,n,k,hs=hs,sg=sg:T(hs-sg*(n+.11),esp/2+.01+sg*(s-hs),k)
                    wood.objeto(nome+f' · folha aberta {i+1}',col,To)
                else:
                    wood.objeto(nome+f' · folha removível {i+1}',col,T)
        if kind == 'loja':
            for s0,s1 in ((start-.47,start-.055),(end+.055,end+.47)):
                for i in range(3):
                    x=s0+i*(s1-s0)/3
                    folhas.caixa(x,-esp*.7-.035,.34,x+(s1-s0)/3-.012,-esp*.7,top,
                                 'Madeira natural' if i==1 else 'Madeira escurecida')
        if kind in ('loja','oficina'):
            madeira.caixa(start-.05,-esp*.79,.016,end+.05,esp*.77,.07,'Pedra calcária')
    segmentos.append((cur,L,0,h))
    for lo,hi,floor,ceil in segmentos:
        p.caixa(lo,-esp/2,max(floor,soco),hi,esp/2,ceil,cor)
        if floor!=0 or ceil<.02 or soco<=0:
            continue
        base.caixa(lo,-esp*.49,0,hi,esp*.49,min(soco,ceil),'Pedra calcária')
        rows=2 if soco >= .28 else 1
        for row in range(rows):
            k0=row*soco/rows+.012
            k1=min(soco*(row+1)/rows-.016,ceil)
            span=lo+.025
            while span<hi-.10:
                edge=min(hi-.016,span+(rng.uniform(.41,.70) if not regular else rng.uniform(.58,.79)))
                tone=rng.choice(['Pedra calcária','Calcário claro','Calcário claro','Calcário escuro'])
                for side in (-1,1):
                    n0,n1=sorted((side*(esp*.46),side*(esp*.5+rng.uniform(.018,.052))))
                    outline=[(span+.028,n0),(edge-.029,n0),(edge,n0+(n1-n0)*.6),
                             (edge-.032,n1),(span+.023,n1),(span,n0+(n1-n0)*.5)]
                    base.adicionar(prisma(outline,k0+rng.uniform(0,.018),k1),tone)
                span=edge+.018
    if nome=='Fechamento da rua' or ' · parede ' in nome:
        # Opus: faixa pintada só nas paredes das alas da casa abastada (ESTILO['faixa']).
        if ESTILO.get('faixa') and ' · parede ' in nome:
            tinta='Ocre vermelho'
            for lo,hi,floor,ceil in segmentos:
                if hi-lo<.045 or floor>.32 or ceil<.65:
                    continue
                face=-esp/2
                p.caixa(lo,face-.009,soco,hi,face+.002,soco+.36,tinta)
        if nome=='Fechamento da rua' and ESTILO.get('capa')=='barro':
            # Opus: muro popular termina em capa de barro arredondada, sem telha.
            lip=esp/2+.02
            p.adicionar(prisma([(0,-lip),(L,-lip),(L,lip),(0,lip)],h,
                               [h+.045,h+.045,h+.045,h+.045]),'Capa de barro')
            p.adicionar(prisma([(0,-lip*.55),(L,-lip*.55),(L,lip*.55),(0,lip*.55)],h+.045,
                               [h+.085]*4),'Capa de barro')
        elif nome=='Fechamento da rua':
            # Capeamento em peças curtas, com ligeira queda para a rua.
            count=math.ceil(L/.64)
            for i in range(count):
                l=i*L/count+.006
                r=(i+1)*L/count-.006
                lip=esp/2+.038
                p.adicionar(prisma([(l,-lip),(r,-lip),(r,lip),(l,lip)],h,
                                   [h+.06,h+.06,h+.092,h+.092]),
                            'Telha ocre' if i%4==1 else 'Telha rubra')
        for center,width,bottom,top,kind in aberturas:
            if kind=='janela':
                for direction in (-1,1):
                    edge=center+direction*(width/2+.015)
                    for j in range(2):
                        l,r=sorted((edge+direction*j*.094,edge+direction*((j+1)*.094-.008)))
                        folhas.caixa(l,-esp/2-.049,bottom,r,-esp/2-.012,top,
                                     'Madeira natural' if j else 'Madeira escurecida')
    for data,suffix in [(p,''),(base,' · embasamento'),(madeira,' · batentes e vergas'),(folhas,' · folhas removíveis')]:
        data.objeto(nome+suffix,col,T)


# Opus: estilo da casa em construção (definido em casa()).
ESTILO={}
ACABAMENTOS={
    (1,'A'):('Adobe claro','rubra'),(1,'B'):('Adobe cru','escura'),(1,'C'):('Reboco ocre','ocre'),
    (2,'A'):('Reboco bege','rubra'),(2,'B'):('Adobe claro','ocre'),(2,'C'):('Reboco rosado','escura'),
    (3,'A'):('Reboco claro','rubra'),(3,'B'):('Reboco ocre','clara'),(3,'C'):('Reboco bege','escura'),
    (4,'A'):('Cal de acabamento','rubra'),(4,'B'):('Reboco claro','ocre'),(4,'C'):('Cal de acabamento','clara'),
    (5,'A'):('Adobe claro','ocre'),(5,'B'):('Reboco bege','rubra'),(5,'C'):('Adobe cru','escura'),
    (6,'A'):('Reboco claro','rubra'),(6,'B'):('Reboco ocre','escura'),(6,'C'):('Reboco bege','clara'),
    (7,'A'):('Adobe cru','escura'),(7,'B'):('Adobe claro','rubra'),(7,'C'):('Adobe cru','ocre'),
}
# Opus: alas com segundo pavimento (tipo, letra, índice da ala) -> altura da parede.
# H04_C já vinha do Codex; H02_C (popular) e H06_C (loja com moradia em cima) são novas.
SOBRADOS={(4,'C',2):4.64,(2,'C',0):4.3,(6,'C',0):4.45}
# Quarteirão 022 (06/12/2026): alturas ajustáveis. Os valores padrão são os de antes (casas, casas-v2 iguais);
# o gerar_q022.py troca por alturas na escala do Nikos (porta 2,1–2,4; peitoril 1,0–1,3; térreo 3,0–3,4).
ESCALA={'porta':2.21,'porta_estreita':2.01,'peitoril':1.34,'janela_topo':1.83,'terreo':2.36,'muro_extra':0.0,
        'peitoril_cima':.55,'janela_cima_topo':1.15,'divisoria':2.2,'vao_divisoria':1.82}
ALTARES={(4,'A'):(5.3,5.6),(4,'B'):(6.3,5.4),(4,'C'):(5.3,5.6)}
POCOS={(4,'A'):(4.5,2.8),(4,'B'):(5.3,3.0),(4,'C'):(4.5,2.8)}
# (placa entre as capas, capas e cumeeira): a placa um tom abaixo dá profundidade sem listras.
TELHADOS={'rubra':('Telha escura','Telha rubra'),'ocre':('Telha rubra','Telha ocre'),
          'escura':('Telha sombra','Telha escura'),'clara':('Telha ocre','Telha clara')}


def cobertura(col,alvenaria,nome,rect,z,axis,rise,cor,rng,beiral=.18):
    """Opus: telhado grego baixo. Placa contínua por água + capas (kalypteres) no sentido
    da queda, cumeeira contínua e testeira de madeira. Antefixas só na casa abastada.
    Substitui o mosaico de telhas soltas do Codex (menos triângulos, leitura mais calma)."""
    x,y,X,Y=rect
    along_x=axis in ('x','s')
    L,W=(X-x,Y-y) if along_x else (Y-y,X-x)
    T=(lambda a,b,c:(x+a,y+b,c)) if along_x else (lambda a,b,c:(x+b,y+a,c))
    mid=W*.5
    sheds=axis=='s'
    base_tom,capa_tom=TELHADOS[ESTILO.get('telhado','rubra')]
    sag=ESTILO.get('cedencia',.03)*rng.uniform(.6,1.25)
    def altura(a,b):
        a=max(0,min(L,a))
        p=(b/W if sheds else (b/mid if b<mid else (W-b)/(W-mid)))
        return z+rise*p-sag*math.sin(math.pi*a/L)
    slabs,ribs,trims,gables=Pecas(),Pecas(),Pecas(),Pecas()
    sections=[-beiral,0,L*.5,L,L+beiral]
    slopes=[(-beiral,W+beiral)] if sheds else [(-beiral,mid),(mid,W+beiral)]
    def placa(bucket,a,b,c,d,bump,thickness,tone):
        pts=[(a,b),(c,b),(c,d),(a,d)]
        top=[altura(u,v)+bump for u,v in pts]
        bucket.adicionar(prisma(pts,[q-thickness for q in top],top),tone)
    n=max(3,round((L+2*beiral)/.42))
    step=(L+2*beiral)/n
    for k,(b,d) in enumerate(slopes):
        for a,c in zip(sections,sections[1:]):
            placa(slabs,a,b,c,d,.075,.11,base_tom)
        eave=b if k==0 else d
        for i in range(n):
            a=-beiral+(i+.5)*step
            tone=capa_tom
            if ESTILO.get('remendos') and rng.random()<.10:
                tone=base_tom  # capa trocada, um tom abaixo: manutenção desigual, sem listras
            placa(ribs,a-.052,b,a+.052,d,.125,.06,tone)
            if ESTILO.get('antefixas'):
                zc=altura(a,eave)+.10
                off=-.02 if eave==b else .02
                ribs.caixa(a-.06,eave+off-.025,zc,a+.06,eave+off+.025,zc+.15,capa_tom)
        for a,c in zip(sections,sections[1:]):
            placa(trims,a,eave-.025,c,eave+.03,.10,.16,'Madeira escurecida')
    if not sheds:
        for a,c in zip(sections,sections[1:]):
            placa(trims,a,mid-.11,c,mid+.11,.17,.10,capa_tom)
    for end in (.0,L):
        for b,d in ([(0,W)] if sheds else [(0,mid),(mid,W)]):
            points=[(end-.125,b),(end+.125,b),(end+.125,d),(end-.125,d)]
            gables.adicionar(prisma(points,z-.025,[max(z+.018,altura(end,p)) for _,p in points]),cor)
    if sheds:
        points=[(0,W-.125),(L,W-.125),(L,W+.125),(0,W+.125)]
        gables.adicionar(prisma(points,z-.027,[altura(a,W)-.017 for a,_ in points]),cor)
    for p,label,target in [(slabs,'Estrutura',col),(ribs,'Telhas',col),(trims,'Cumeeira e beirais',col),
                           (gables,'Empenas e fechos',alvenaria)]:
        p.objeto(nome+' · '+label,target,T)


def inclinacao(span,graus,shed=False):
    """Opus: altura da cumeeira a partir do ângulo (telhados gregos de 15 a 22 graus)."""
    return (span if shed else span/2)*math.tan(math.radians(graus))


def na_face(a,b,z):
    """Opus: transforma (s ao longo da parede, n normal, k altura); n<0 é o lado de fora."""
    ax,ay=a
    L=math.dist(a,b)
    ux,uy=(b[0]-ax)/L,(b[1]-ay)/L
    return (lambda s,n,k:(ax+ux*s-uy*n,ay+uy*s+ux*n,z+k)),L


def toldo(col,nome,a,b,z,centro,largura,topo,esp=.25):
    """Opus: toldo curto de madeira e telha sobre a abertura de loja ou oficina, preso por
    mãos-francesas. Projeta 0,62 u para fora: não invade a rua além do lote."""
    T,L=na_face(a,b,z)
    p=Pecas()
    s0,s1=max(.05,centro-largura/2-.3),min(L-.05,centro+largura/2+.3)
    f=-esp/2
    k=topo+.16
    p.adicionar(prisma([(s0,f-.62),(s1,f-.62),(s1,f),(s0,f)],[k-.05,k-.05,k+.12,k+.12],
                       [k+.0,k+.0,k+.17,k+.17]),'Telha ocre')
    p.caixa(s0,f-.66,k-.09,s1,f-.6,k+.02,'Madeira escurecida')
    for s in (s0+.12,s1-.18):
        p.caixa(s,f-.58,k-.42,s+.07,f,k-.33,'Madeira natural')
        p.caixa(s,f-.08,k-.62,s+.07,f,k-.05,'Madeira natural')
    p.objeto(nome,col,T)


def portada(col,a,b,z,centro,largura,topo,rica,esp=.24):
    """Opus: entrada marcada (prothyron simples): pilastras de pedra, verga e soleira.
    Na casa abastada, um pequeno telhado sobre a verga. Única marca de riqueza voltada à rua."""
    T,L=na_face(a,b,z)
    p=Pecas()
    f=-esp/2
    s0,s1=centro-largura/2,centro+largura/2
    for lo,hi in ((s0-.26,s0),(s1,s1+.26)):
        p.caixa(lo,f-.10,0,hi,f+.01,topo+.02,'Calcário claro')
    p.caixa(s0-.34,f-.14,topo,s1+.34,f+.01,topo+.24,'Pedra calcária')
    p.caixa(s0-.2,f-.38,-.04,s1+.2,f+.02,.09,'Calcário claro')
    if rica:
        k=topo+.24
        p.adicionar(prisma([(s0-.48,f-.6),(s1+.48,f-.6),(s1+.48,f),(s0-.48,f)],
                           [k-.02,k-.02,k+.16,k+.16],[k+.07,k+.07,k+.25,k+.25]),'Telha rubra')
        p.caixa(s0-.5,f-.64,k-.02,s1+.5,f-.59,k+.07,'Madeira escurecida')
        for s in (s0-.42,s1+.35):
            p.caixa(s,f-.55,k-.1,s+.07,f,k+.0,'Madeira natural')
            p.caixa(s,f-.08,k-.45,s+.07,f,k-.02,'Madeira natural')
    p.objeto('Portada da entrada',col,T)


def forno(col,x,y,z):
    """Opus: forno de olaria baixo, de planta octogonal e cúpula facetada."""
    p=Pecas()
    r0,r1,r2=.80,.76,.36
    ring=lambda r,h:[(x+r*math.cos(i*math.pi/4+.39),y+r*math.sin(i*math.pi/4+.39),z+h) for i in range(8)]
    v=ring(r0,0)+ring(r1,.85)+ring(r2,1.38)+[(x,y,z+1.46)]
    f=[tuple(reversed(range(8)))]
    for ring_i in (0,8):
        f+=[(ring_i+i,ring_i+(i+1)%8,ring_i+8+(i+1)%8,ring_i+8+i) for i in range(8)]
    f+=[(16+i,16+(i+1)%8,24) for i in range(8)]
    p.adicionar((v,f),'Adobe cru')
    p.caixa(x-.26,y-.84,z,x+.26,y-.55,z+.46,'Sombra de aberturas')
    p.caixa(x-.34,y-.87,z+.46,x+.34,y-.52,z+.55,'Calcário escuro')
    p.caixa(x-.13,y-.13,z+1.40,x+.13,y+.13,z+1.50,'Sombra de aberturas')
    p.objeto('Forno de olaria',col)


def altar(col,x,y,z):
    """Opus: altar doméstico (bomos) no pátio, como o de Zeus Herkeios."""
    p=Pecas()
    p.caixa(x-.30,y-.30,z,x+.30,y+.30,z+.08,'Pedra calcária')
    p.caixa(x-.23,y-.23,z+.08,x+.23,y+.23,z+.66,'Calcário claro')
    p.caixa(x-.28,y-.28,z+.66,x+.28,y+.28,z+.74,'Pedra calcária')
    p.objeto('Altar do pátio',col)


def poco(col,x,y,z):
    """Opus: boca de poço/cisterna octogonal."""
    p=Pecas()
    out=[(x+.40*math.cos(i*math.pi/4),y+.40*math.sin(i*math.pi/4)) for i in range(8)]
    p.adicionar(prisma(out,z,z+.58),'Calcário claro')
    inn=[(x+.27*math.cos(i*math.pi/4),y+.27*math.sin(i*math.pi/4)) for i in range(8)]
    p.adicionar(prisma(inn,z+.4,z+.585),'Sombra de aberturas')
    p.objeto('Boca de poço',col)


def madeira_empilhada(col,x,y,z,comp=2.3):
    """Opus: pranchas e toras sob o telheiro da carpintaria."""
    p=Pecas()
    for j,(dy,dz,h) in enumerate([(0,0,.16),(.2,0,.16),(.4,0,.16),(.1,.16,.15),(.3,.16,.15),(.2,.31,.13)]):
        p.caixa(x,y+dy,z+dz,x+comp-(j%2)*.25,y+dy+.17,z+dz+h,
                'Madeira natural' if j%3 else 'Madeira escurecida')
    p.objeto('Madeira empilhada',col)


def janelas_altas(vaos,L,h,base=3.3,largura=.5):
    """Opus: janelas do sobrado nos trechos livres da parede (não sobrepõem vãos térreos)."""
    out=[]
    for s in (L*.22,L*.5,L*.78):
        lo,hi=s-largura/2-.15,s+largura/2+.15
        if lo<.3 or hi>L-.3 or any(not (hi<c-w/2 or lo>c+w/2) for c,w,_,_,_ in vaos+out):
            continue
        out.append((s,largura,base,min(h-.25,base+.58),'janela'))
        if len(out)==2:
            break
    return sorted(vaos+out)


def mesa(col,nome,x,y,z,w=.99,d=.52,h=.78):
    p=Pecas()
    p.caixa(x,y,z+h-.08,x+w,y+d,z+h,'Madeira natural')
    for ax in (x+.07,x+w-.15):
        for ay in (y+.06,y+d-.13):
            p.caixa(ax,ay,z,ax+.08,ay+.075,z+h-.05,'Madeira escurecida')
    p.objeto(nome,col)


def degraus(col,nome,x,y,z,w,delta,count):
    p=Pecas()
    if count <= 0:
        return
    for i in range(count):
        p.caixa(x,y+i*.275,z,x+w,y+(i+1)*.275+.008,z+delta*(i+1)/count,
                'Pedra calcária' if i%2 else 'Calcário claro')
        # Interiores 06/12: topo de cada degrau vira chão no jogo (niveis.json)
        NIVEIS['pisos'].append([x,x+w,y+i*.275,y+(i+1)*.275+.008,z+delta*(i+1)/count,None])
    p.objeto(nome,col)


# Interiores 06/12/2026: dados de circulação de cada casa (chão próprio, escadas, guardas, pavimento superior),
# gravados em niveis.json no referencial Blender do lote (x, y, z para cima); o jogo converte para o glTF.
NIVEIS={'pisos':[],'guardas':[],'altos':[]}


def escada_interna(col,ala,x0,x1,y0,y1,eixo,sobe,piso0,piso1,n=9):
    """Escada de madeira encostada na parede, dentro da ala, até o pavimento de cima (piso1).
    eixo 'x' ou 'y' = direção da subida; sobe = +1/-1. Devolve o retângulo do vão no piso de cima
    (sem o último degrau, que fica no nível do sobrado) para recortar a laje."""
    p=Pecas()
    L=(x1-x0) if eixo=='x' else (y1-y0)
    passo=L/n
    degs=[]
    for k in range(n):
        a=k*passo if sobe>0 else L-(k+1)*passo
        b=a+passo
        topo=piso0+(piso1-piso0)*(k+1)/n
        if eixo=='x':
            r=(x0+a,x0+b,y0,y1)
        else:
            r=(x0,x1,y0+a,y0+b)
        # degrau: tábua de 6 cm sobre um bloco de apoio (lido como escada maciça de madeira)
        p.caixa(r[0],r[2],topo-.06,r[1],r[3],topo,'Madeira natural')
        p.caixa(r[0]+.02,r[2]+.02,piso0,r[1]-.02,r[3]-.02,topo-.06,'Madeira escurecida')
        NIVEIS['pisos'].append([r[0],r[1],r[2],r[3],topo,topo-.6])
        degs.append((r,topo))
    # guarda do lado aberto (corrimão de madeira com montantes)
    if eixo=='x':
        lado=(y0-.05,y0) if ala['aberto']=='-' else (y1,y1+.05)
    else:
        lado=(x0-.05,x0) if ala['aberto']=='-' else (x1,x1+.05)
    for k,(r,topo) in enumerate(degs):
        if k<2:
            continue
        if eixo=='x':
            p.caixa(r[0],lado[0],topo,r[0]+.06,lado[1],topo+.9,'Madeira escurecida')
            p.caixa(r[0],lado[0],topo+.84,r[1],lado[1],topo+.92,'Madeira natural')
        else:
            p.caixa(lado[0],r[2],topo,lado[1],r[2]+.06,topo+.9,'Madeira escurecida')
            p.caixa(lado[0],r[2],topo+.84,lado[1],r[3],topo+.92,'Madeira natural')
    p.objeto(ala['nome']+' · escada para o sobrado',col)
    # guardas no jogo: lado aberto a partir do 3º degrau (sempre); lado aberto inteiro e ponta de baixo só no alto
    graus=[d for d in degs[2:-1]]
    def faixa(rs):
        if eixo=='x':
            return [min(r[0] for r,_ in rs),max(r[1] for r,_ in rs),lado[0]-.05,lado[1]+.05]
        return [lado[0]-.05,lado[1]+.05,min(r[2] for r,_ in rs),max(r[3] for r,_ in rs)]
    NIVEIS['guardas'].append(faixa(graus)+[None,None])
    NIVEIS['guardas'].append(faixa(degs[:-1])+[piso1-.6,None])
    pe=degs[0][0]
    if eixo=='x':
        e=pe[0] if sobe>0 else pe[1]
        NIVEIS['guardas'].append([e-.05,e+.05,y0,y1,piso1-.6,None])
    else:
        e=pe[2] if sobe>0 else pe[3]
        NIVEIS['guardas'].append([x0,x1,e-.05,e+.05,piso1-.6,None])
    vao=[min(r[0] for r,_ in degs[:-1]),max(r[1] for r,_ in degs[:-1]),
         min(r[2] for r,_ in degs[:-1]),max(r[3] for r,_ in degs[:-1])]
    return vao


def horta(col,x,y,z,w,d,rng):
    p=Pecas()
    for i in range(4):
        a=x+i*w/4
        p.caixa(a,y,z,a+w/4-.19,y+d,z+.125,'Solo cultivado')
        for k in range(max(3,int(d/.62))):
            cx,cy=a+w/8-.10,y+.33+k*.58
            for th in (0,2.1,4.2):
                u,v=math.cos(th),math.sin(th)
                h=rng.uniform(.23,.39)
                p.adicionar(([(cx-.05*v,cy+.05*u,z+.13),(cx+.05*v,cy-.05*u,z+.13),
                              (cx+.21*u,cy+.21*v,z+h),(cx+.065*u,cy+.065*v,z+h+.04),
                              (cx,cy,z+.108)],
                              [(0,1,2,3),(4,1,0),(4,2,1),(4,3,2),(4,0,3)]),'Folhas')
    p.objeto('Canteiros e brotos',col)


def instancia(col,source,nome,xyz,scale=1,rotation=0):
    obj=bpy.data.objects.new(nome,None)
    col.objects.link(obj)
    obj.instance_type='COLLECTION'
    obj.instance_collection=source
    obj.location=xyz
    obj.scale=(scale,)*3
    obj.rotation_euler.z=rotation
    return obj


LOG_PORTAS=[]   # Interiores 06/12: conferência de onde cada porta ficou


def casa(parent,spec,props):
    n,letter,w,d,titulo,alas=spec
    name=f'H{n:02}_{letter}_{NOMES[n-1]}'
    rng=Random(n*133+ord(letter))
    col=colecao(name,parent)
    p=colecao('Alvenaria e pisos',col)
    r=colecao('Coberturas removíveis',col)
    f=colecao('Vida doméstica',col)
    # Opus: reboco e telha por variante. A letra A mantém o reboco escolhido pelo Codex.
    acabamento,telhado=ACABAMENTOS[(n,letter)]
    ESTILO.clear()
    ESTILO.update(telhado=telhado,
                  capa='barro' if n in (1,2,7) else 'telha',
                  remendos=n in (1,7) or (n,letter)==(2,'B'),
                  antefixas=n==4, faixa=n==4,
                  cedencia={1:.05,2:.045,7:.055,4:.012}.get(n,.03),
                  abertas=True)
    col['revisão']='Opus 06/12/2026 + Interiores 06/12/2026 (Claude) · experimental, aguarda avaliação'
    acesso=ACESSO[n-1]
    # Interiores 06/12: portas de 1,35 u (vão livre de ~1,18 u entre os batentes) (Nikos precisa passar sem mira fina)
    pw=max(PORTA[n-1],1.35)
    for k in NIVEIS: NIVEIS[k].clear()
    sup=None
    esc=None
    if n==1 and letter=='B':
        acesso='Porta interativa futura'
    height=ALTURAS[n-1]
    base=.44 if (n==1 and letter=='C') else .12
    base_patio=.14 if (n==3 and letter=='C') else 0
    col['descrição']=titulo
    col['lote_u']=[w,d]
    col['acesso']=acesso
    col['vão_entrada_nominal_u']=pw
    col['critério_pivô']='Centro horizontal do lote ao nível da base'
    col['frente']='-Y Blender, +Z glTF'
    col['estado']='Experimental · aguarda avaliação'
    bloco(p,'Solo do lote',-w/2,-d/2,0,w/2,d/2,.04,'Piso de terra')
    px=lambda x:x-w/2
    py=lambda y:y-d/2
    RETAS=[(px(a[1]),py(a[2]),px(a[3]),py(a[4])) for a in alas]
    PORTAS=[]   # Interiores 06/12: ponto do lado de fora de cada porta (móveis do pátio ficam longe)
    for index,(func,x,y,X,Y,axis,side) in enumerate(alas):
        x,y,X,Y=px(x),py(y),px(X),py(Y)
        level=base+(.30 if n==3 and letter=='C' and index==0 else 0)
        h=height-(.19 if index else 0)
        if n==7 and index: h=1.93
        h=SOBRADOS.get((n,letter,index),h)
        if n==1 and letter=='C': h=2.02
        floor='Piso de pedra' if n==4 or (n in (5,6) and index==0) else 'Piso de terra'
        bloco(p,func+' · fundação',x-.038,y-.037,.018,X+.038,Y+.039,level,'Pedra calcária')
        bloco(p,func+' · piso',x+.022,y+.022,level-.025,X-.022,Y-.022,level+.045,floor)
        NIVEIS['pisos'].append([x+.022,X-.022,y+.022,Y-.022,level+.045,None])
        # Interiores 06/12: a divisória é decidida antes, para a porta não cair em cima dela
        cut=x+(X-x)*(.57 if n<4 else .61) if (X-x>4.05 and Y-y>2.4 and not (index==0 and n in (5,6))) else None
        if (n,letter,index)==(2,'C',0): cut=None   # Interiores 06/12: sala única, a divisória caía no pé da escada
        def divisa(a,b):
            # parede no limite lateral ou de fundo do lote: pode ser geminada, então fica cega
            if abs(a[0]-b[0])<.01: return abs(abs(a[0])-w/2)<.9
            return a[1]>d/2-.9 and b[1]>d/2-.9
        # Opus: inclinação grega, baixa (antes ~28°; agora 15–22° conforme o tipo).
        span=(Y-y) if axis in ('x','s') else (X-x)
        graus={1:18,2:18,3:17,4:15,5:17,6:17,7:19}[n]
        rise=inclinacao(span,graus-5 if axis=='s' else graus,axis=='s')
        materiais=acabamento if index!=2 or n==4 else 'Adobe claro'
        lados=[('F',(x,y),(X,y)),('R',(X,y),(X,Y)),('B',(X,Y),(x,Y)),('L',(x,Y),(x,y))]
        vaos_frente=[]
        principal=index==0 or (n==6 and func.startswith('Moradia'))
        width=1.81 if n in (5,6) and index==0 else (pw if principal else 1.35)
        kind=('loja' if n==6 else 'oficina') if n in (5,6) and index==0 else ('aberto' if acesso=='Interior futuro' or n in (2,5) else 'porta')
        # Interiores 06/12: a porta só fica onde o lado de fora é livre (não abre para a parede de outra ala),
        # longe da divisória e dos pilares da galeria; se a face não tem lugar, vai para outra face.
        def ponto(face,s,o,t=0):
            fa,fb=[(a0,b0) for f0,a0,b0 in lados if f0==face][0]
            L0=math.dist(fa,fb); ux,uy=(fb[0]-fa[0])/L0,(fb[1]-fa[1])/L0
            return fa[0]+ux*(s+t)+uy*o, fa[1]+uy*(s+t)-ux*o   # o>0: para fora (normal à direita do sentido a→b)
        def livre(face,s,folga=.25):
            fa,fb=[(a0,b0) for f0,a0,b0 in lados if f0==face][0]
            L0=math.dist(fa,fb)
            if s<width/2+.15 or s>L0-width/2-.15: return False
            cx_,cy_=ponto(face,s,0)
            if cut is not None and face in ('F','B') and abs(cx_-cut)<width/2+.35: return False
            if n==4 and index==0 and face=='F' and any(abs(cx_-ax)<.6 for ax in (x+3.2,x+4.8,x+6.4)): return False
            for o in (.45,1.05):
                for t in (-folga,0,folga):
                    qx,qy=ponto(face,s,o,t)
                    if qy>-d/2+.25 and (abs(qx)>w/2-.45 or qy>d/2-.48): return False   # muro do lote
                    for j,r0 in enumerate(RETAS):
                        if j!=index and r0[0]-.3<qx<r0[2]+.3 and r0[1]-.3<qy<r0[3]+.3: return False   # parede + corpo
            return True
        if not (n==6 and letter=='C' and index==0):
            L0=math.dist(*[(a0,b0) for f0,a0,b0 in lados if f0==side][0])
            pref=L0*(.49 if n==1 else .54)
            cx_=ponto(side,pref,0)[0]
            if cut is not None and side in ('F','B') and abs(cx_-cut)<width/2+.35:
                meio=(x+cut)/2 if cut-x>=X-cut else (cut+X)/2
                pref=(meio-x) if side=='F' else (X-meio)
            if n==4 and index==0 and side=='F': pref=4.0   # entre os pilares da galeria (x+3,2 e x+4,8)
            achou=None
            for face in [side]+[f0 for f0 in ('F','R','L','B') if f0!=side]:
                fa,fb=[(a0,b0) for f0,a0,b0 in lados if f0==face][0]
                if face!=side and divisa(fa,fb): continue
                L0=math.dist(fa,fb); p0=pref if face==side else L0*.54
                cands=sorted((k*.05 for k in range(int(L0/.05)+1)),key=lambda s:abs(s-p0))
                # primeiro com corredor largo à frente (0,9 u), depois o mínimo (0,5 u)
                achou=next(((face,s) for s in cands if livre(face,s,.45)),None) or next(((face,s) for s in cands if livre(face,s)),None)
                if achou: break
            if achou: side,centro_porta=achou
            else: centro_porta=pref
            PORTAS.append(ponto(side,centro_porta,.8))
            LOG_PORTAS.append((name,index,func,side,round(centro_porta,2),bool(achou)))
        for face,a,b in lados:
            L=math.dist(a,b)
            vaos=[]
            if face==side:
                center=centro_porta if not (n==6 and letter=='C' and index==0) else L*.5
                if n==6 and letter=='C' and index==0:
                    vaos=[(L*.26,1.62,.07,2.13,'loja'),(L*.74,1.62,.07,2.13,'loja')]
                else:
                    top=min(h-.15,ESCALA['porta'] if width>1.25 else ESCALA['porta_estreita'])
                    vaos=[(center,width,0,top,kind)]
            elif L>2.3 and face in (('R','F') if n!=1 else ('R',)) and not (h>4 and face=='F') and not divisa(a,b):
                vaos=[(L*.66,.41 if n<4 else .49,ESCALA['peitoril'],min(h-.13,ESCALA['janela_topo']),'janela')]
            if face==side:
                vaos_frente=[v for v in vaos if v[4] in ('loja','oficina')]
            if h>4:
                # Opus: sobrado em duas faixas de parede; janelas de cima livres dos vãos térreos.
                parede(p,f'{func} · parede {face}',a,b,level,ESCALA['terreo'],materiais,rng,vaos,regular=n==4)
                jc=(ESCALA['peitoril_cima'],ESCALA['janela_cima_topo'])
                cima=[(L*.5,.5,*jc,'janela')] if L<2.8 else [(L*.3,.5,*jc,'janela'),(L*.7,.5,*jc,'janela')]
                if divisa(a,b): cima=[]   # Interiores 06/12: sem janela em parede geminada (RES-04)
                if sup is None: sup=colecao('Pavimento superior',col)
                parede(sup,f'{func} · sobrado {face}',a,b,level+ESCALA['terreo'],h-ESCALA['terreo'],materiais,rng,cima,soco=0)
                continue
            parede(p,f'{func} · parede {face}',a,b,level,h,materiais,rng,vaos,regular=n==4)
        if cut is not None:
            hd=min(h*.81,ESCALA['divisoria'])
            parede(p,func+' · divisória',(cut,y+.12),(cut,Y-.12),level+.042,hd,
                   'Reboco bege',rng,[(.51*(Y-y-.24),1.3,0,min(ESCALA['vao_divisoria'],hd-.12),'aberto')]
                   if Y-y>2.1 else [],esp=.16,soco=.10)
        if h>4:
            # Interiores 06/12: escada interna de madeira até o sobrado; a laje ganha o vão da escada.
            if esc is None: esc=colecao('Escadas',col)
            piso0,piso1=level+.045,level+ESCALA['terreo']+.10
            i_=.125   # escadas a 1 u da parede do lado alto: patamar livre para sair no sobrado
            if (n,letter)==(4,'C'):
                # pé da escada dentro do cômodo (antes ficava contra a parede da frente)
                vao=escada_interna(esc,{'nome':func,'aberto':'-'},X-i_-1.2,X-i_,y+i_+1.0,y+i_+1.0+2.61,'y',-1,piso0,piso1)
            elif (n,letter)==(2,'C'):
                vao=escada_interna(esc,{'nome':func,'aberto':'-'},x+i_+1.0,x+i_+1.0+2.61,Y-i_-1.2,Y-i_,'x',-1,piso0,piso1)
            else:
                vao=escada_interna(esc,{'nome':func,'aberto':'-'},X-i_-.6-2.61,X-i_-.6,Y-i_-1.2,Y-i_,'x',-1,piso0,piso1)
            lx0,lx1,ly0,ly1=x+.08,X-.08,y+.08,Y-.08
            laje=Pecas()
            for r0 in [(lx0,ly0,vao[0],ly1),(vao[1],ly0,lx1,ly1),(vao[0],ly0,vao[1],vao[2]),(vao[0],vao[3],vao[1],ly1)]:
                if r0[2]-r0[0]>.02 and r0[3]-r0[1]>.02:
                    laje.caixa(r0[0],r0[1],level+ESCALA['terreo']-.12,r0[2],r0[3],level+ESCALA['terreo']+.10,'Madeira natural')
                    NIVEIS['pisos'].append([r0[0],r0[2],r0[1],r0[3],piso1,piso1-.6])
            laje.objeto('Piso do sobrado',sup)
            NIVEIS['altos'].append({'r':[x,X,y,Y],'piso':piso1,'corte':piso1-.6})
            # Opus: linha de vigas aparente marca o segundo pavimento por fora.
            vigas=Pecas()
            e=.155
            for a0,b0,a1,b1 in ((x-e,y-e,X+e,y-.10),(X+.10,y-e,X+e,Y+e),(x-e,Y+.10,X+e,Y+e),(x-e,y-e,x-.10,Y+e)):
                vigas.caixa(a0,b0,level+ESCALA['terreo']-.06,a1,b1,level+ESCALA['terreo']+.04,'Madeira escurecida')
            vigas.objeto(func+' · linha de vigas do sobrado',sup)
        cobertura(r,p,func,(x,y,X,Y),level+h,axis,rise,materiais,rng)
        if index==0 and n==1 and side=='F':
            passo=.375 if letter=='C' else .065
            if esc is None: esc=colecao('Escadas',col)   # Interiores 06/12: degraus são chão, não parede
            degraus(esc,'Soleira',x+centro_porta-.57,y-(.55 if letter=='C' else .275),
                    .041,1.14,passo,2 if letter=='C' else 1)
        if n in (5,6) and index==0 and side=='F':
            # Opus: toldo curto sobre a abertura de trabalho, voltado para a rua.
            for c0,w0,_,t0,_ in vaos_frente:
                toldo(r,func+' · toldo',(x,y),(X,y),level,c0,w0,t0)   # Interiores 06/12: some com o telhado quando Nikos entra
        if n in (5,6) and index==0:
            bw=min(1.35,X-x-.72)
            by=y+.64
            # Interiores 06/12: se a bancada fica atrás da abertura da rua, vai para a parede do fundo (passagem livre)
            if side=='F' and any(c0-w0/2-.6<.40+bw and c0+w0/2+.6>.40 for c0,w0,_,_,_ in vaos_frente):
                by=Y-.66   # encostada na parede (sem vão morto atrás)
            mesa(f,'Bancada de ofício' if n==5 else 'Balcão de venda',x+.40,by,level+.046,bw,.48,.84)
            if props.get('kylix'):
                instancia(f,props['kylix'],'Louça junto à bancada',(x+.67,by+.17,level+.89),.84)
            if n==6 and side=='F' and props.get('pithos'):
                # Opus: mercadoria à vista na abertura da loja (ânforas reaproveitadas).
                T,_=na_face((x,y),(X,y),level+.046)
                for c0,w0,_,_,_ in vaos_frente:
                    for s0,n0 in ((c0-w0/2-.3,.45),(c0+w0/2+.3,.45),(c0+w0/2+.42,-.36)):   # Interiores 06/12: ao lado do vão, não dentro
                        instancia(f,props['pithos'],'Mercadoria · ânfora',T(s0,n0,0),.56)
        elif props.get('pithos') and (index or n in (1,7)):
            instancia(f,props['pithos'],'Recipiente reaproveitado',(X-.56,Y-.54,level+.047),.88)
        if n==4 and index==0:
            little=Pecas()
            for ax in (x+.55,X-2.16):
                little.caixa(ax,Y-1.00,level+.042,ax+1.61,Y-.27,level+.32,'Madeira natural')
                little.caixa(ax+.05,Y-.95,level+.32,ax+1.56,Y-.3,level+.43,'Linho')
            little.objeto('Leitos baixos · recepção',f)
            for ax in [x+3.2,x+4.8,x+6.4]:
                bloco(p,'Pilar de galeria',ax-.105,y-.94,level,ax+.105,y-.73,level+2.42,'Madeira natural')
            bloco(p,'Verga da galeria',x+2.89,y-1.01,level+2.38,x+6.75,y+.06,level+2.53,'Madeira escurecida')
            cobertura(r,p,'Galeria do pátio',(x+2.95,y-.94,x+6.70,y+.015),level+2.48,'s',.245,materiais,rng,.106)
    # O muro recebe vãos independentemente da cobertura das alas.
    ex=w/2-.22
    depth=d/2
    if n in (5,6):
        gate=w*.76
        start=w*.57
    elif n==1 and letter=='B':
        gate=None
        start=0
    else:
        gate=w*(.67 if n in (2,3) else .50)
        start=0
    if n==7:
        gate=w*.67
    if n==2 and letter=='C':
        gate=w*.39
        start=.21
    if gate is not None:
        gw=1.6 if acesso=='Interior futuro' else (1.5 if n>=5 else 1.45)   # Interiores 06/12: portão por onde Nikos passa
        # Interiores 06/12: o muro da rua começa onde a loja/oficina da frente termina (não tapa o vão dela) e o
        # portão fica todo no trecho livre, sem bater na parede de uma ala encostada no muro.
        frente=[r0 for r0 in RETAS if r0[1]<-depth+1.2]
        if n in (5,6) and frente:
            start=max(start,max(r0[2] for r0 in frente)+ex)
        ocup=[(r0[0]-.2,r0[2]+.2) for r0 in frente]
        c0=gate-w/2
        cands=sorted((-ex+start+.12+gw/2+k*.01 for k in range(int((2*ex-start)/.01)+1)),key=lambda c:abs(c-c0))
        livre_=[c for c in cands if c+gw/2<=ex-.12+1e-6 and not any(o0<c+gw/2-.05 and c-gw/2+.05<o1 for o0,o1 in ocup)]
        if livre_: gate=livre_[0]+w/2
        # Opus: muro da rua mais alto nas casas de mais recursos (privacidade do pátio).
        front_h={1:1.95,2:2.05,3:2.25,4:2.4,5:2.2,6:2.3,7:1.85}[n]+ESCALA['muro_extra']
        parede(p,'Fechamento da rua',(-ex+start,-depth+.21),(ex,-depth+.21),.042,front_h,
               acabamento,rng,[(gate-.22-start,gw,0,front_h-.29,
               'aberto' if acesso=='Interior futuro' else 'portao')],esp=.24)
        if n in (3,4):
            portada(p,(-ex+start,-depth+.21),(ex,-depth+.21),.042,gate-.22-start,gw,front_h-.29,n==4)
    PORTAO=(gate-w/2,-depth+1.0) if gate is not None else None
    def seg(p,a,b):
        ax,ay=a; bx,by=b; dx,dy=bx-ax,by-ay; L2=dx*dx+dy*dy or 1e-9
        t=max(0,min(1,((p[0]-ax)*dx+(p[1]-ay)*dy)/L2))
        return math.dist(p,(ax+t*dx,ay+t*dy))
    if PORTAO: PORTAS.append(PORTAO)
    # Interiores 06/12: caminho a pé (grade de 0,2 u, contornando as alas) do portão até cada porta
    CAMINHO=[]
    if PORTAO:
        G=.2
        def solto(c):
            qx,qy=c[0]*G,c[1]*G
            if abs(qx)>w/2-.5 or abs(qy)>d/2-.5: return False
            return not any(r0[0]-.4<qx<r0[2]+.4 and r0[1]-.4<qy<r0[3]+.4 for r0 in RETAS)
        cel=lambda p:(round(p[0]/G),round(p[1]/G))
        ini=cel(PORTAO); pai={ini:None}; fila=[ini]
        for a0 in fila:   # (a lista cresce durante o laço: busca em largura)
            for di,dk in ((1,0),(-1,0),(0,1),(0,-1)):
                b0=(a0[0]+di,a0[1]+dk)
                if b0 not in pai and solto(b0): pai[b0]=a0; fila.append(b0)
        for q in PORTAS:
            c=cel(q)
            if c not in pai: continue
            while c is not None: CAMINHO.append(c); c=pai[c]
    # distância (em passos de 0,2 u) de cada célula até o caminho, até 16 passos
    PERTO_CAM={c:0 for c in CAMINHO}; fila=list(PERTO_CAM)
    for a0 in fila:   # (a lista cresce durante o laço: busca em largura)
        if PERTO_CAM[a0]>=16: continue
        for di in (-1,0,1):
            for dk in (-1,0,1):
                b0=(a0[0]+di,a0[1]+dk)
                if b0 not in PERTO_CAM: PERTO_CAM[b0]=PERTO_CAM[a0]+1; fila.append(b0)
    def longe(x0,y0,r):
        # Interiores 06/12: móvel do pátio fora da frente das portas e do portão (Nikos passa sem esbarrar).
        # Fica onde estava se já está longe; senão, o ponto livre mais próximo; sem ponto livre, o mais afastado das portas.
        cands=[]
        for i in range(-int(w/.2),int(w/.2)+1):
            for k in range(-int(d/.2),int(d/.2)+1):
                qx,qy=x0+i*.2,y0+k*.2
                if any(r0[0]-r-.15<qx<r0[2]+r+.15 and r0[1]-r-.15<qy<r0[3]+r+.15 for r0 in RETAS): continue
                if abs(qx)>w/2-r-.3 or abs(qy)>d/2-r-.3: continue
                folga=min([math.dist((qx,qy),q) for q in PORTAS] or [9])-r-1.05
                if CAMINHO:   # nem no caminho a pé do portão até cada porta
                    folga=min(folga,PERTO_CAM.get((round(qx/.2),round(qy/.2)),17)*.2-r-.55)
                cands.append((folga>=0,-math.dist((qx,qy),(x0,y0)) if folga>=0 else folga,qx,qy))
        if not cands: return x0,y0
        _,_,qx,qy=max(cands)
        return qx,qy
    for label,a,b,wall_h in [
        ('Divisa oeste',(-ex,-depth+.21),(-ex,depth-.25),1.15 if n==7 else 1.54),
        ('Divisa leste',(ex,depth-.25),(ex,-depth+.21),1.11 if n==7 else 1.44),
        ('Fechamento posterior',(-ex,depth-.25),(ex,depth-.25),1.00 if n==7 else 1.37),
    ]:
        if n==1 and letter=='B' and label=='Divisa oeste':
            continue
        parede(p,label,a,b,.042,wall_h,acabamento,rng,esp=.20,soco=.235)
    if n in (2,3,4,5,6,7):
        x,y=longe(px(w*.67),py(d*.37 if n!=6 else d*.56),.8)
        mat='Piso de pedra' if n in (3,4,6) else 'Terra compactada'
        bloco(p,'Superfície de trabalho no pátio',x-.73,y-.65,.044,x+.63,y+.72,.095+base_patio,mat)
        if props.get('pithos'):
            instancia(f,props['pithos'],'Pithos do pátio',(x+.28,y+.46,.097+base_patio),.92)
    if n==2:
        x,y=longe(px(w*.65),py(d*.5),.7)
        mesa(f,'Banco de trabalho doméstico',x-.57,y-.18,.05,.85,.40,.44)
        if props.get('brazier'):
            instancia(f,props['brazier'],'Fogareiro reaproveitado',(x+.54,y-.36,.055),.84)
    if n==3:
        pavers=Pecas()
        for j in range(6):
            x=px(w*.71)+(rng.random()-.5)*.16
            y=py(1.18+j*.59)
            pavers.caixa(x-.39,y,.045,x+.40,y+.43,.079,
                         'Piso de pedra' if j%2 else 'Calcário claro')
        pavers.objeto('Lajes espaçadas da entrada',p)
    if n==4:
        rug=Pecas()
        for j in range(4):
            for i in range(8):
                x,y=px(w*.37)+i*.42,py(d*.54)+j*.42
                rug.caixa(x,y,.041,x+.404,y+.405,.085,
                          ('Piso de pedra','Calcário claro','Pedra calcária')[(i+j*2)%3])
        rug.objeto('Pavimento de pedra junto à galeria',p)
    if n==5:
        x,y=longe(px(w*.54)-.05,py(d*.51)+.37,.85); x,y=x+.05,y-.37   # centro real da bancada
        mesa(f,'Bancada secundária de trabalho',x-.78,y+.14,.048,1.47,.46,.67)
        if letter=='A' and props.get('kylix'):
            for i in range(4):
                instancia(f,props['kylix'],'Peça em secagem',(x-.55+i*.31,y+.32,.725),.91+i*.06)
    if n==3 and letter=='C':
        if esc is None: esc=colecao('Escadas',col)
        degraus(esc,'Transição de cota no pátio',px(4.42),py(5.06),.043,1.29,.37,2)
    if n==7:
        z=.43 if letter=='C' else .046
        if letter=='C':
            bloco(p,'Patamar de horta',px(4.45),py(8.63),.018,px(w-.47),py(d-.48),z,'Pedra calcária')
            if esc is None: esc=colecao('Escadas',col)
            degraus(esc,'Acesso ao patamar',px(6),py(8.03),.046,1.23,.384,2)
        x0,y0,hw,hd=(6.13,5.48,4.13,5.82) if letter=='A' else ((6.45,7.18,4.31,3.91) if letter=='B' else (4.78,8.92,4.42,4.22))
        horta(f,px(x0),py(y0),z,hw,hd,rng)
    # Opus: poucos objetos que explicam o uso do pátio e do ofício.
    if n==3:
        altar(f,*longe(px(w*.45),py(d*.55),.4),.045+base_patio)
    if (n,letter) in ALTARES:
        altar(f,*longe(px(ALTARES[(n,letter)][0]),py(ALTARES[(n,letter)][1]),.4),.085)
        poco(f,*longe(px(POCOS[(n,letter)][0]),py(POCOS[(n,letter)][1]),.5),.045)
    if (n,letter)==(5,'A'):
        forno(f,*longe(px(6.55),py(4.45),.85),.045)
    if (n,letter)==(5,'C'):
        madeira_empilhada(f,px(.75),py(8.4),.045)
    if (n,letter)==(1,'A') and props.get('pithos'):
        instancia(f,props['pithos'],'Hídria junto à porta',(*longe(px(w*.2),py(1.25),.25),.045),.6)
    return col,r
